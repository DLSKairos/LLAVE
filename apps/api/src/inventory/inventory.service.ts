import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Contract,
  Inventory,
  InventoryItem,
  InventoryType,
  Prisma,
  Property,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { AiService } from '../ai/ai.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { INVENTORY_TIMELINE_EVENT_TYPES } from '../common/constants/inventory-timeline.constants';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { TimelineService } from '../timeline/timeline.service';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { SignInventoryDto } from './dto/sign-inventory.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';

type ContractWithProperty = Contract & { property: Property };
export type InventoryWithItems = Inventory & { items: InventoryItem[] };
type InventoryWithRelations = InventoryWithItems & { contract: ContractWithProperty };

export interface DepreciationCalculationResult {
  returnInventoryId: string;
  deliveryInventoryId: string;
  deliveryDate: Date;
  returnDate: Date;
  items: InventoryItem[];
}

const EXTENSION_BY_MIMETYPE: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const INVENTORY_TYPE_LABEL: Record<InventoryType, string> = {
  [InventoryType.DELIVERY]: 'entrega',
  [InventoryType.RETURN]: 'devolución',
};

/**
 * `/api/inventory` — actas de entrega/devolución de un contrato (sección 7,
 * Bloque 6). Mismo patrón de ownership y firma biométrica que
 * `ContractsService` (ver comentarios de ese archivo), aplicado sobre
 * `Inventory`/`InventoryItem` en lugar de `Contract`.
 *
 * Decisión de diseño (no está en el schema — regla absoluta #1, no se
 * inventan campos): los valores de referencia de la depreciación (
 * `replacementValue`, `depreciatedValue`, `depreciationRate`) SIEMPRE viven
 * en los ítems del acta DELIVERY. El acta RETURN no necesita sus propios
 * ítems — `calculateDepreciation` lee y actualiza directamente los ítems del
 * DELIVERY del mismo contrato. Esto evita duplicar el inventario completo en
 * dos actas y mantiene una única fuente de verdad por contrato.
 */
@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly timelineService: TimelineService,
    private readonly aiService: AiService,
  ) {}

  /**
   * POST /api/inventory — [landlord/staff del contrato]. Reglas: el
   * contrato debe existir con ownership; solo puede existir un acta DELIVERY
   * y una RETURN por contrato (409 si ya existe una del mismo tipo); un acta
   * RETURN solo puede crearse si ya existe una DELIVERY firmada por ambas
   * partes (409 si no).
   */
  async create(requester: AuthenticatedUser, dto: CreateInventoryDto): Promise<InventoryWithItems> {
    const contract = await this.findContractOrFail(dto.contractId);

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException(
        'No tienes permiso para crear actas de inventario sobre este contrato',
      );
    }

    const existing = await this.prisma.inventory.findFirst({
      where: { contractId: contract.id, type: dto.type },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(
        `Este contrato ya tiene un acta de ${INVENTORY_TYPE_LABEL[dto.type]} registrada`,
      );
    }

    if (dto.type === InventoryType.RETURN) {
      const delivery = await this.prisma.inventory.findFirst({
        where: { contractId: contract.id, type: InventoryType.DELIVERY },
      });

      if (!delivery || !delivery.landlordSignedAt || !delivery.tenantSignedAt) {
        throw new ConflictException(
          'Debes tener un acta de entrega firmada por ambas partes antes de crear el acta de devolución',
        );
      }
    }

    const inventory = await this.prisma.inventory.create({
      data: { contractId: contract.id, type: dto.type, notes: dto.notes },
      include: { items: true },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_CREATED,
      title: `Acta de ${INVENTORY_TYPE_LABEL[dto.type]} creada`,
      description: `Se creó el acta de ${INVENTORY_TYPE_LABEL[dto.type]} del inventario`,
      metadata: { inventoryId: inventory.id, contractId: contract.id },
    });

    return inventory;
  }

  /** GET /api/inventory/contract/:contractId — landlord, tenant del contrato o staff. */
  async findByContract(
    requester: AuthenticatedUser,
    contractId: string,
  ): Promise<InventoryWithItems[]> {
    const contract = await this.findContractOrFail(contractId);

    if (!this.canView(requester, contract)) {
      throw new ForbiddenException('No tienes permiso para ver el inventario de este contrato');
    }

    const inventories = await this.prisma.inventory.findMany({
      where: { contractId },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
    });

    return Promise.all(inventories.map((inventory) => this.withSignedItemPhotos(inventory)));
  }

  /** GET /api/inventory/:id — acta completa con ítems, fotos firmadas al vuelo. */
  async findOne(requester: AuthenticatedUser, id: string): Promise<InventoryWithItems> {
    const inventory = await this.findInventoryOrFail(id);

    if (!this.canView(requester, inventory.contract)) {
      throw new ForbiddenException('No tienes permiso para ver esta acta de inventario');
    }

    return this.withSignedItemPhotos(inventory);
  }

  /**
   * POST /api/inventory/:id/items — agrega un ítem, con foto opcional a
   * `inventory/[inventoryId]/` (sección 9.2). Solo permitido si el acta no
   * está cerrada (firmada por ambas partes).
   */
  async addItem(
    requester: AuthenticatedUser,
    id: string,
    dto: CreateInventoryItemDto,
    file?: Express.Multer.File,
  ): Promise<InventoryItem> {
    const inventory = await this.findInventoryOrFail(id);

    if (!this.canManageProperty(requester, inventory.contract.property)) {
      throw new ForbiddenException('No tienes permiso para modificar los ítems de esta acta');
    }

    this.assertNotClosed(inventory);

    const photoUrl = file ? await this.uploadItemPhoto(inventory.id, file) : undefined;

    const item = await this.prisma.inventoryItem.create({
      data: {
        inventoryId: inventory.id,
        name: dto.name,
        description: dto.description,
        condition: dto.condition,
        replacementValue: dto.replacementValue,
        photoUrl,
      },
    });

    await this.timelineService.record({
      propertyId: inventory.contract.propertyId,
      type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_ITEM_ADDED,
      title: 'Ítem agregado al acta',
      description: `Se agregó "${item.name}" al acta de ${INVENTORY_TYPE_LABEL[inventory.type]}`,
      metadata: { inventoryId: inventory.id, itemId: item.id },
    });

    return this.withSignedItemPhoto(item);
  }

  /**
   * PATCH /api/inventory/:id/items/:itemId — actualiza un ítem (mismos
   * campos de la creación, todos opcionales) y opcionalmente reemplaza su
   * foto. Misma regla de acta no cerrada.
   */
  async updateItem(
    requester: AuthenticatedUser,
    id: string,
    itemId: string,
    dto: UpdateInventoryItemDto,
    file?: Express.Multer.File,
  ): Promise<InventoryItem> {
    const inventory = await this.findInventoryOrFail(id);

    if (!this.canManageProperty(requester, inventory.contract.property)) {
      throw new ForbiddenException('No tienes permiso para modificar los ítems de esta acta');
    }

    this.assertNotClosed(inventory);

    const item = this.findItemInInventoryOrFail(inventory, itemId);

    let photoUrl = item.photoUrl ?? undefined;
    if (file) {
      if (item.photoUrl) {
        await this.storageService.remove(item.photoUrl).catch(() => undefined);
      }
      photoUrl = await this.uploadItemPhoto(inventory.id, file);
    }

    const updated = await this.prisma.inventoryItem.update({
      where: { id: itemId },
      data: {
        name: dto.name,
        description: dto.description,
        condition: dto.condition,
        replacementValue: dto.replacementValue,
        photoUrl,
      },
    });

    await this.timelineService.record({
      propertyId: inventory.contract.propertyId,
      type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_ITEM_UPDATED,
      title: 'Ítem del acta actualizado',
      description: `Se actualizó "${updated.name}" en el acta de ${INVENTORY_TYPE_LABEL[inventory.type]}`,
      metadata: { inventoryId: inventory.id, itemId: updated.id },
    });

    return this.withSignedItemPhoto(updated);
  }

  /** DELETE /api/inventory/:id/items/:itemId — borra el ítem y su foto del storage. Misma regla de acta no cerrada. */
  async removeItem(
    requester: AuthenticatedUser,
    id: string,
    itemId: string,
  ): Promise<{ deleted: true }> {
    const inventory = await this.findInventoryOrFail(id);

    if (!this.canManageProperty(requester, inventory.contract.property)) {
      throw new ForbiddenException('No tienes permiso para modificar los ítems de esta acta');
    }

    this.assertNotClosed(inventory);

    const item = this.findItemInInventoryOrFail(inventory, itemId);

    await this.prisma.inventoryItem.delete({ where: { id: itemId } });

    if (item.photoUrl) {
      await this.storageService.remove(item.photoUrl).catch(() => undefined);
    }

    await this.timelineService.record({
      propertyId: inventory.contract.propertyId,
      type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_ITEM_REMOVED,
      title: 'Ítem eliminado del acta',
      description: `Se eliminó "${item.name}" del acta de ${INVENTORY_TYPE_LABEL[inventory.type]}`,
      metadata: { inventoryId: inventory.id, itemId: item.id },
    });

    return { deleted: true };
  }

  /**
   * POST /api/inventory/:id/sign — firma biométrica (mismo patrón que
   * `ContractsService.sign`): landlord/staff → `landlordSignature*`, tenant
   * del contrato → `tenantSignature*`. Cada parte firma una sola vez (409 si
   * re-firma). Un acta DELIVERY requiere al menos 1 ítem para poder
   * firmarse (por cualquiera de las dos partes). Al quedar firmada por
   * ambas partes se registra un TimelineEvent adicional de cierre.
   */
  async sign(
    requester: AuthenticatedUser,
    id: string,
    dto: SignInventoryDto,
  ): Promise<InventoryWithItems> {
    const inventory = await this.findInventoryOrFail(id);
    const contract = inventory.contract;

    const isTenant = requester.role === UserRole.TENANT && requester.id === contract.tenantId;
    const isLandlordSide = this.canManageProperty(requester, contract.property);

    if (!isTenant && !isLandlordSide) {
      throw new ForbiddenException('No tienes permiso para firmar esta acta');
    }

    if (inventory.type === InventoryType.DELIVERY && inventory.items.length === 0) {
      throw new ConflictException(
        'El acta de entrega debe tener al menos un ítem antes de firmarse',
      );
    }

    const gps: Prisma.InputJsonValue = { lat: dto.gps.lat, lng: dto.gps.lng };
    const now = new Date();

    const data: Prisma.InventoryUpdateInput = isTenant
      ? this.buildTenantSignatureData(inventory, dto.signatureSvg, gps, now)
      : this.buildLandlordSignatureData(inventory, dto.signatureSvg, gps, now);

    const updated = await this.prisma.inventory.update({
      where: { id: inventory.id },
      data,
      include: { items: true },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: isTenant
        ? INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_SIGNED_BY_TENANT
        : INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_SIGNED_BY_LANDLORD,
      title: isTenant ? 'El arrendatario firmó el acta' : 'El arrendador firmó el acta',
      description: `Se registró la firma biométrica del acta de ${INVENTORY_TYPE_LABEL[inventory.type]}`,
      metadata: { inventoryId: inventory.id },
    });

    if (updated.landlordSignedAt && updated.tenantSignedAt) {
      await this.timelineService.record({
        propertyId: contract.propertyId,
        type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_CLOSED,
        title: `Acta de ${INVENTORY_TYPE_LABEL[inventory.type]} firmada`,
        description: 'Ambas partes firmaron el acta de inventario',
        metadata: { inventoryId: inventory.id, contractId: contract.id },
      });
    }

    return this.withSignedItemPhotos(updated);
  }

  /**
   * POST /api/inventory/:id/calculate-depreciation — [landlord/staff], solo
   * sobre actas RETURN. Toma los ítems del acta DELIVERY del mismo
   * contrato, calcula su depreciación con `AiService.calculateDepreciation`
   * usando `deliveryDate` = fecha en la que el DELIVERY quedó firmado por
   * ambas partes (o su `createdAt` si por algún motivo no la tiene) y
   * `returnDate` = ahora, y persiste `depreciatedValue`/`depreciationRate`
   * en esos mismos ítems del DELIVERY (ver la nota de diseño en el
   * encabezado de esta clase).
   */
  async calculateDepreciation(
    requester: AuthenticatedUser,
    id: string,
  ): Promise<DepreciationCalculationResult> {
    const returnInventory = await this.findInventoryOrFail(id);
    const contract = returnInventory.contract;

    if (!this.canManageProperty(requester, contract.property)) {
      throw new ForbiddenException('No tienes permiso para calcular la depreciación de esta acta');
    }

    if (returnInventory.type !== InventoryType.RETURN) {
      throw new ConflictException('Solo puedes calcular la depreciación en un acta de devolución');
    }

    const delivery = await this.prisma.inventory.findFirst({
      where: { contractId: contract.id, type: InventoryType.DELIVERY },
      include: { items: true },
    });

    if (!delivery) {
      throw new ConflictException('No existe un acta de entrega para este contrato');
    }

    const deliveryDate =
      delivery.landlordSignedAt && delivery.tenantSignedAt
        ? new Date(Math.max(delivery.landlordSignedAt.getTime(), delivery.tenantSignedAt.getTime()))
        : delivery.createdAt;
    const returnDate = new Date();

    const results = await this.aiService.calculateDepreciation(
      delivery.items.map((item) => ({
        itemId: item.id,
        name: item.name,
        originalValue: item.replacementValue,
      })),
      deliveryDate,
      returnDate,
    );

    const resultByItemId = new Map(results.map((result) => [result.itemId, result]));

    if (resultByItemId.size > 0) {
      await this.prisma.$transaction(
        delivery.items
          .filter((item) => resultByItemId.has(item.id))
          .map((item) => {
            const result = resultByItemId.get(item.id)!;
            return this.prisma.inventoryItem.update({
              where: { id: item.id },
              data: {
                depreciatedValue: result.depreciatedValue,
                depreciationRate: result.depreciationRate,
              },
            });
          }),
      );
    }

    const updatedItems = await this.prisma.inventoryItem.findMany({
      where: { inventoryId: delivery.id },
      orderBy: { createdAt: 'asc' },
    });

    await this.timelineService.record({
      propertyId: contract.propertyId,
      type: INVENTORY_TIMELINE_EVENT_TYPES.INVENTORY_DEPRECIATION_CALCULATED,
      title: 'Depreciación de inventario calculada',
      description:
        'Se calculó la depreciación de los ítems del acta de entrega al momento de la devolución',
      metadata: { deliveryInventoryId: delivery.id, returnInventoryId: returnInventory.id },
    });

    return {
      returnInventoryId: returnInventory.id,
      deliveryInventoryId: delivery.id,
      deliveryDate,
      returnDate,
      items: await this.withSignedPhotosForItems(updatedItems),
    };
  }

  // ─── Firma (privado) ────────────────────────────────────────────────

  private buildTenantSignatureData(
    inventory: Inventory,
    signatureSvg: string,
    gps: Prisma.InputJsonValue,
    now: Date,
  ): Prisma.InventoryUpdateInput {
    if (inventory.tenantSignedAt) {
      throw new ConflictException('Ya firmaste esta acta');
    }

    return { tenantSignatureSvg: signatureSvg, tenantSignatureGps: gps, tenantSignedAt: now };
  }

  private buildLandlordSignatureData(
    inventory: Inventory,
    signatureSvg: string,
    gps: Prisma.InputJsonValue,
    now: Date,
  ): Prisma.InventoryUpdateInput {
    if (inventory.landlordSignedAt) {
      throw new ConflictException('Ya firmaste esta acta');
    }

    return { landlordSignatureSvg: signatureSvg, landlordSignatureGps: gps, landlordSignedAt: now };
  }

  // ─── Ownership (sección 6, mismo criterio que ContractsService) ──────

  private canManageProperty(requester: AuthenticatedUser, property: Property): boolean {
    if (property.landlordId === requester.id) {
      return true;
    }

    return (
      requester.role === UserRole.AGENCY_ADMIN &&
      requester.agencyId !== null &&
      requester.agencyId === property.agencyId
    );
  }

  private canView(requester: AuthenticatedUser, contract: ContractWithProperty): boolean {
    if (requester.id === contract.landlordId || requester.id === contract.tenantId) {
      return true;
    }

    if (requester.role === UserRole.AGENCY_ADMIN) {
      return requester.agencyId !== null && requester.agencyId === contract.property.agencyId;
    }

    if (requester.role === UserRole.AGENT) {
      return (
        requester.agencyId !== null &&
        requester.agencyId === contract.property.agencyId &&
        contract.landlordId === requester.id
      );
    }

    return false;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────

  private async findContractOrFail(contractId: string): Promise<ContractWithProperty> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { property: true },
    });

    if (!contract) {
      throw new NotFoundException('El contrato no existe');
    }

    return contract;
  }

  private async findInventoryOrFail(id: string): Promise<InventoryWithRelations> {
    const inventory = await this.prisma.inventory.findUnique({
      where: { id },
      include: { items: true, contract: { include: { property: true } } },
    });

    if (!inventory) {
      throw new NotFoundException('El acta de inventario no existe');
    }

    return inventory;
  }

  private findItemInInventoryOrFail(inventory: InventoryWithItems, itemId: string): InventoryItem {
    const item = inventory.items.find((candidate) => candidate.id === itemId);

    if (!item) {
      throw new NotFoundException('El ítem no pertenece a esta acta de inventario');
    }

    return item;
  }

  /** Un acta está cerrada cuando ambas partes ya firmaron; sus ítems dejan de ser editables. */
  private assertNotClosed(inventory: Inventory): void {
    if (inventory.landlordSignedAt && inventory.tenantSignedAt) {
      throw new ConflictException(
        'El acta ya está firmada por ambas partes y no se puede modificar',
      );
    }
  }

  private async uploadItemPhoto(inventoryId: string, file: Express.Multer.File): Promise<string> {
    const storagePath = `inventory/${inventoryId}/${randomUUID()}${this.resolveExtension(file)}`;
    await this.storageService.upload(storagePath, file.buffer, file.mimetype);
    return storagePath;
  }

  private resolveExtension(file: Express.Multer.File): string {
    return EXTENSION_BY_MIMETYPE[file.mimetype] ?? extname(file.originalname) ?? '.jpg';
  }

  /**
   * Transforma `InventoryItem.photoUrl` (PATH del bucket) a una URL firmada
   * al vuelo (regla absoluta #9), mismo patrón que
   * `PropertiesService.withSignedPhotos`.
   */
  private async withSignedItemPhoto(item: InventoryItem): Promise<InventoryItem> {
    if (!item.photoUrl) {
      return item;
    }
    const signedUrl = await this.storageService.getSignedUrl(item.photoUrl);
    return { ...item, photoUrl: signedUrl };
  }

  private async withSignedPhotosForItems(items: InventoryItem[]): Promise<InventoryItem[]> {
    return Promise.all(items.map((item) => this.withSignedItemPhoto(item)));
  }

  private async withSignedItemPhotos<T extends InventoryWithItems>(inventory: T): Promise<T> {
    return { ...inventory, items: await this.withSignedPhotosForItems(inventory.items) };
  }
}
