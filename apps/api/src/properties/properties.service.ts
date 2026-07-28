import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Property, UserRole } from '@prisma/client';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { ACTIVE_CONTRACT_STATUSES } from '../common/constants/contract.constants';
import { PROPERTY_TIMELINE_EVENT_TYPES } from '../common/constants/timeline.constants';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { PaginatedTimelineEvents, TimelineService } from '../timeline/timeline.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { ListPropertiesQueryDto } from './dto/list-properties-query.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

export interface PaginatedProperties {
  items: Property[];
  total: number;
  page: number;
  limit: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

const EXTENSION_BY_MIMETYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly timelineService: TimelineService,
  ) {}

  /**
   * POST /api/properties — [LANDLORD, AGENCY_ADMIN, AGENT]. Para LANDLORD,
   * `landlordId` es el propio usuario y el inmueble no queda ligado a
   * ninguna agencia. Para AGENCY_ADMIN/AGENT, `agencyId` es el de su
   * agencia y `landlordId` es el usuario creador (el schema no tiene un
   * campo "ownerId" separado — se reutiliza `landlordId` tal cual está
   * definido en el modelo `Property`, sección 5 del documento maestro).
   */
  async create(requester: AuthenticatedUser, dto: CreatePropertyDto): Promise<Property> {
    const { landlordId, agencyId } = this.resolveOwnership(requester);

    const property = await this.prisma.property.create({
      data: {
        name: dto.name,
        address: dto.address,
        city: dto.city,
        type: dto.type,
        description: dto.description,
        serviceMode: dto.serviceMode,
        serviceUnits: dto.serviceUnits,
        landlordId,
        agencyId,
      },
    });

    await this.timelineService.record({
      propertyId: property.id,
      type: PROPERTY_TIMELINE_EVENT_TYPES.PROPERTY_CREATED,
      title: 'Inmueble creado',
      description: `Se creó el inmueble "${property.name}"`,
    });

    return property;
  }

  /**
   * GET /api/properties — listado según rol (sección 6):
   * LANDLORD ve los propios, AGENCY_ADMIN todos los de su agencia, AGENT
   * los de su agencia que él mismo creó, TENANT los que tienen un contrato
   * activo con él.
   */
  async findMany(
    requester: AuthenticatedUser,
    query: ListPropertiesQueryDto,
  ): Promise<PaginatedProperties> {
    const page = query.page ?? DEFAULT_PAGE;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where: Prisma.PropertyWhereInput = {
      ...this.buildRoleWhere(requester),
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      items: await Promise.all(items.map((property) => this.withSignedPhotos(property))),
      total,
      page,
      limit,
    };
  }

  /** GET /api/properties/:id — detalle, con ownership de la sección 6. */
  async findOne(requester: AuthenticatedUser, id: string): Promise<Property> {
    const property = await this.findPropertyOrFail(id);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException('No tienes permiso para ver este inmueble');
    }

    return this.withSignedPhotos(property);
  }

  /** PATCH /api/properties/:id — dueño (`landlordId`) o staff de la agencia del inmueble. */
  async update(
    requester: AuthenticatedUser,
    id: string,
    dto: UpdatePropertyDto,
  ): Promise<Property> {
    const property = await this.findPropertyOrFail(id);

    if (!this.canManage(requester, property)) {
      throw new ForbiddenException('No tienes permiso para actualizar este inmueble');
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: {
        name: dto.name,
        address: dto.address,
        city: dto.city,
        type: dto.type,
        description: dto.description,
        serviceMode: dto.serviceMode,
        serviceUnits: dto.serviceUnits,
        status: dto.status,
      },
    });

    if (dto.status && dto.status !== property.status) {
      await this.timelineService.record({
        propertyId: id,
        type: PROPERTY_TIMELINE_EVENT_TYPES.PROPERTY_STATUS_CHANGED,
        title: 'Estado del inmueble actualizado',
        description: `El estado cambió de "${property.status}" a "${dto.status}"`,
        metadata: { from: property.status, to: dto.status },
      });
    }

    return this.withSignedPhotos(updated);
  }

  /**
   * DELETE /api/properties/:id — solo si no tiene contratos en un estado
   * activo (sección 7): ACTIVE, SENT, SIGNED_BY_TENANT, EXPIRING_SOON.
   */
  async remove(requester: AuthenticatedUser, id: string): Promise<void> {
    const property = await this.findPropertyOrFail(id);

    if (!this.canManage(requester, property)) {
      throw new ForbiddenException('No tienes permiso para eliminar este inmueble');
    }

    const activeContractsCount = await this.prisma.contract.count({
      where: { propertyId: id, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
    });

    if (activeContractsCount > 0) {
      throw new ConflictException(
        'No puedes eliminar este inmueble porque tiene contratos activos. Termina o cancela los contratos primero',
      );
    }

    try {
      await this.prisma.$transaction([
        this.prisma.timelineEvent.deleteMany({ where: { propertyId: id } }),
        this.prisma.property.delete({ where: { id } }),
      ]);
    } catch (error) {
      // El inmueble puede seguir teniendo registros relacionados (por ejemplo,
      // contratos en un estado no activo como TERMINATED/EXPIRED, o
      // inventarios/mantenimientos/recibos de bloques futuros) con relación
      // requerida y sin cascada — Postgres rechaza el borrado con una
      // violación de FK. Se traduce a un 409 con el formato estándar del API
      // en lugar de dejar escapar el error interno de Prisma (regla #10).
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException(
          'No puedes eliminar este inmueble porque tiene registros asociados (contratos, inventarios, mantenimientos o recibos)',
        );
      }
      throw error;
    }

    await Promise.all(
      property.photos.map((photoPath) =>
        this.storageService.remove(photoPath).catch(() => undefined),
      ),
    );
  }

  /**
   * POST /api/properties/:id/photos — sube hasta 10 fotos (validadas en el
   * controller con `ParseFilePipe`) a `properties/[propertyId]/` en el
   * storage y agrega sus paths a `Property.photos`.
   */
  async addPhotos(
    requester: AuthenticatedUser,
    id: string,
    files: Express.Multer.File[],
  ): Promise<Property> {
    const property = await this.findPropertyOrFail(id);

    if (!this.canManage(requester, property)) {
      throw new ForbiddenException('No tienes permiso para modificar las fotos de este inmueble');
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('Debes adjuntar al menos una foto');
    }

    const uploadedPaths: string[] = [];
    for (const file of files) {
      const storagePath = `properties/${id}/${randomUUID()}${this.resolveExtension(file)}`;
      await this.storageService.upload(storagePath, file.buffer, file.mimetype);
      uploadedPaths.push(storagePath);
    }

    const updated = await this.prisma.property.update({
      where: { id },
      data: { photos: { push: uploadedPaths } },
    });

    await this.timelineService.record({
      propertyId: id,
      type: PROPERTY_TIMELINE_EVENT_TYPES.PROPERTY_PHOTOS_ADDED,
      title: 'Fotos agregadas',
      description: `Se agregaron ${uploadedPaths.length} foto(s) al inmueble`,
      metadata: { photos: uploadedPaths },
    });

    return this.withSignedPhotos(updated);
  }

  /**
   * DELETE /api/properties/:id/photos/:photoUrl — `photoUrl` es el PATH
   * (no la URL firmada) guardado en `Property.photos`, URL-encoded.
   */
  async removePhoto(
    requester: AuthenticatedUser,
    id: string,
    encodedPhotoPath: string,
  ): Promise<Property> {
    const property = await this.findPropertyOrFail(id);

    if (!this.canManage(requester, property)) {
      throw new ForbiddenException('No tienes permiso para modificar las fotos de este inmueble');
    }

    const photoPath = decodeURIComponent(encodedPhotoPath);

    if (!property.photos.includes(photoPath)) {
      throw new NotFoundException('La foto no pertenece a este inmueble');
    }

    const remainingPhotos = property.photos.filter((existing) => existing !== photoPath);

    const updated = await this.prisma.property.update({
      where: { id },
      data: { photos: { set: remainingPhotos } },
    });

    await this.storageService.remove(photoPath);

    await this.timelineService.record({
      propertyId: id,
      type: PROPERTY_TIMELINE_EVENT_TYPES.PROPERTY_PHOTO_REMOVED,
      title: 'Foto eliminada',
      description: 'Se eliminó una foto del inmueble',
      metadata: { photo: photoPath },
    });

    return this.withSignedPhotos(updated);
  }

  /** GET /api/properties/:id/timeline — orden desc por `occurredAt`, paginado. */
  async findTimeline(
    requester: AuthenticatedUser,
    id: string,
    page?: number,
    limit?: number,
  ): Promise<PaginatedTimelineEvents> {
    const property = await this.findPropertyOrFail(id);

    if (!(await this.canView(requester, property))) {
      throw new ForbiddenException(
        'No tienes permiso para ver la línea de tiempo de este inmueble',
      );
    }

    return this.timelineService.findByProperty(id, page ?? DEFAULT_PAGE, limit ?? DEFAULT_LIMIT);
  }

  // ─── Ownership (sección 6) ────────────────────────────────────────────

  private resolveOwnership(requester: AuthenticatedUser): {
    landlordId: string;
    agencyId: string | null;
  } {
    if (requester.role === UserRole.LANDLORD) {
      return { landlordId: requester.id, agencyId: null };
    }

    // AGENCY_ADMIN o AGENT (únicos otros roles habilitados por @Roles() en el controller).
    if (!requester.agencyId) {
      throw new ForbiddenException('No perteneces a ninguna agencia');
    }

    return { landlordId: requester.id, agencyId: requester.agencyId };
  }

  private buildRoleWhere(requester: AuthenticatedUser): Prisma.PropertyWhereInput {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return { landlordId: requester.id };

      case UserRole.AGENCY_ADMIN:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { agencyId: requester.agencyId };

      case UserRole.AGENT:
        if (!requester.agencyId) {
          throw new ForbiddenException('No perteneces a ninguna agencia');
        }
        return { agencyId: requester.agencyId, landlordId: requester.id };

      case UserRole.TENANT:
        return {
          contracts: {
            some: { tenantId: requester.id, status: { in: [...ACTIVE_CONTRACT_STATUSES] } },
          },
        };

      default:
        // PROPERTY_OWNER (V3, sin implementar aún): sin acceso de lectura por ahora.
        return { id: '__unreachable__' };
    }
  }

  private async canView(requester: AuthenticatedUser, property: Property): Promise<boolean> {
    switch (requester.role) {
      case UserRole.LANDLORD:
        return property.landlordId === requester.id;

      case UserRole.AGENCY_ADMIN:
        return requester.agencyId !== null && requester.agencyId === property.agencyId;

      case UserRole.AGENT:
        return (
          requester.agencyId !== null &&
          requester.agencyId === property.agencyId &&
          property.landlordId === requester.id
        );

      case UserRole.TENANT: {
        const contract = await this.prisma.contract.findFirst({
          where: {
            propertyId: property.id,
            tenantId: requester.id,
            status: { in: [...ACTIVE_CONTRACT_STATUSES] },
          },
          select: { id: true },
        });
        return Boolean(contract);
      }

      default:
        return false;
    }
  }

  /** Dueño (`landlordId`) o AGENCY_ADMIN de la agencia del inmueble (mismo patrón que `UsersService.canModify`). */
  private canManage(requester: AuthenticatedUser, property: Property): boolean {
    if (property.landlordId === requester.id) {
      return true;
    }

    return (
      requester.role === UserRole.AGENCY_ADMIN &&
      requester.agencyId !== null &&
      requester.agencyId === property.agencyId
    );
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private async findPropertyOrFail(id: string): Promise<Property> {
    const property = await this.prisma.property.findUnique({ where: { id } });

    if (!property) {
      throw new NotFoundException('El inmueble no existe');
    }

    return property;
  }

  /**
   * Transforma los PATHS guardados en `photos` a URLs firmadas al vuelo
   * (regla absoluta #9). `Property.photos` en base de datos siempre
   * conserva los paths, nunca URLs.
   */
  private async withSignedPhotos(property: Property): Promise<Property> {
    if (property.photos.length === 0) {
      return property;
    }

    const signedPhotos = await Promise.all(
      property.photos.map((photoPath) => this.storageService.getSignedUrl(photoPath)),
    );

    return { ...property, photos: signedPhotos };
  }

  private resolveExtension(file: Express.Multer.File): string {
    return EXTENSION_BY_MIMETYPE[file.mimetype] ?? extname(file.originalname) ?? '.jpg';
  }
}
