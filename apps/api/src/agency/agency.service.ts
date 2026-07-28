import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Agency,
  ContractStatus,
  MaintenanceStatus,
  PaymentStatus,
  Prisma,
  PropertyStatus,
  User,
  UserRole,
} from '@prisma/client';
import { AuthService, PublicUser } from '../auth/auth.service';
import { AuthenticatedUser } from '../auth/types/jwt-payload.type';
import { INVITATION_EXPIRATION_DAYS } from '../common/constants/auth.constants';
import { SERVICE_BILL_STATUSES } from '../common/constants/service-bill.constants';
import { currentPeriod, periodsBetween, shiftPeriod } from '../common/utils/date.util';
import { AppConfig } from '../config/configuration';
import { MailService } from '../notifications/mail/mail.service';
import { tenantInvitationTemplate } from '../notifications/mail/templates/tenant-invitation.template';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAgencyDto } from './dto/create-agency.dto';
import { IncomeReportQueryDto } from './dto/income-report-query.dto';
import { InviteAgentDto } from './dto/invite-agent.dto';
import { UpdateAgencyDto } from './dto/update-agency.dto';
import { UpdateAgentStatusDto } from './dto/update-agent-status.dto';

/**
 * `Contract.status` para los que `PaymentsService` genera cobros (mismo
 * criterio que `BILLABLE_CONTRACT_STATUSES` en `PaymentsService`, duplicado
 * aquí porque esa constante es privada al módulo de pagos). Se usa para
 * saber, dentro de un inmueble, cuál es "el contrato vigente" del que
 * mostrar el estado de pago del mes en el dashboard.
 */
const CONTRACT_STATUSES_WITH_PAYMENTS: readonly ContractStatus[] = [
  ContractStatus.ACTIVE,
  ContractStatus.EXPIRING_SOON,
];

export type PropertyMonthPaymentStatus = 'PAID' | 'PENDING' | 'OVERDUE' | 'NONE';

export interface PropertySnapshotItem {
  id: string;
  name: string;
  status: PropertyStatus;
  agent: { id: string; name: string };
  paymentStatus: PropertyMonthPaymentStatus;
}

export interface AgentPerformance {
  agentId: string;
  name: string;
  assignedProperties: number;
  activeContracts: number;
  monthIncome: number;
  overdueAmount: number;
  openMaintenance: number;
}

export interface AgencyDashboard {
  kpis: {
    totalProperties: number;
    /** Porcentaje `RENTED / total`, redondeado a 1 decimal. 0 si no hay inmuebles. */
    occupancyRate: number;
    /** Suma de `Payment.amount` con `status=PAID` del período actual. */
    monthIncome: number;
    /** Suma de `Payment.amount` con `status=PENDING` del período actual. */
    monthPending: number;
    /** Suma de `Payment.amount` con `status=OVERDUE` del período actual. */
    monthOverdue: number;
    activeContracts: number;
    expiringContracts: number;
  };
  propertiesSnapshot: PropertySnapshotItem[];
  alerts: {
    /** Conteo de TODOS los pagos en mora (cualquier período), no solo el mes actual — a diferencia de `kpis.monthOverdue`. */
    overduePayments: number;
    expiringContracts: number;
    openMaintenance: number;
    pendingBills: number;
  };
  agents: AgentPerformance[];
}

export interface IncomeReportItem {
  period: string;
  paid: number;
  pending: number;
  overdue: number;
}

export interface IncomeReport {
  from: string;
  to: string;
  series: IncomeReportItem[];
  totals: { paid: number; pending: number; overdue: number };
}

export interface OccupancyBreakdownItem {
  key: string;
  total: number;
  available: number;
  rented: number;
  maintenance: number;
  occupancyRate: number;
}

export interface OccupancyReport {
  totals: OccupancyBreakdownItem;
  byCity: OccupancyBreakdownItem[];
  byType: OccupancyBreakdownItem[];
}

export interface DelinquencyItem {
  propertyId: string;
  propertyName: string;
  tenantName: string;
  overdueAmount: number;
  overdueCount: number;
  oldestDueDate: Date;
}

@Injectable()
export class AgencyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  /** POST /api/agency — [AGENCY_ADMIN sin agencia aún] crea la agencia y la asocia al usuario. */
  async create(requester: AuthenticatedUser, dto: CreateAgencyDto): Promise<Agency> {
    if (requester.agencyId) {
      throw new ConflictException('Ya tienes una agencia asociada a tu cuenta');
    }

    if (dto.nit) {
      await this.assertNitAvailable(dto.nit);
    }

    const agency = await this.prisma.agency.create({
      data: {
        name: dto.name,
        nit: dto.nit,
        logoUrl: dto.logoUrl,
        phone: dto.phone,
        address: dto.address,
      },
    });

    await this.prisma.user.update({
      where: { id: requester.id },
      data: { agencyId: agency.id },
    });

    return agency;
  }

  /** GET /api/agency — [AGENCY_ADMIN, AGENT] datos de la agencia propia. */
  async findOwn(requester: AuthenticatedUser): Promise<Agency> {
    return this.getOwnAgencyOrFail(requester);
  }

  /** PATCH /api/agency — [AGENCY_ADMIN] actualiza los datos de la agencia. */
  async update(requester: AuthenticatedUser, dto: UpdateAgencyDto): Promise<Agency> {
    const agency = await this.getOwnAgencyOrFail(requester);

    if (dto.nit && dto.nit !== agency.nit) {
      await this.assertNitAvailable(dto.nit);
    }

    return this.prisma.agency.update({
      where: { id: agency.id },
      data: {
        name: dto.name,
        nit: dto.nit,
        logoUrl: dto.logoUrl,
        phone: dto.phone,
        address: dto.address,
      },
    });
  }

  /**
   * POST /api/agency/invite-agent — [AGENCY_ADMIN] igual patrón que
   * invite-tenant pero con role=AGENT y agencyId de la agencia del emisor.
   */
  async inviteAgent(requester: AuthenticatedUser, dto: InviteAgentDto): Promise<PublicUser> {
    const agency = await this.getOwnAgencyOrFail(requester);

    let agent = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (agent && agent.role !== UserRole.AGENT) {
      throw new ConflictException(
        'Ya existe una cuenta registrada con este correo con un rol distinto',
      );
    }

    if (agent && agent.agencyId && agent.agencyId !== agency.id) {
      throw new ConflictException('Este agente ya pertenece a otra inmobiliaria');
    }

    if (!agent) {
      agent = await this.prisma.user.create({
        data: {
          email: dto.email,
          name: dto.name ?? dto.email.split('@')[0],
          phone: dto.phone,
          role: UserRole.AGENT,
          agencyId: agency.id,
        },
      });
    } else if (!agent.agencyId) {
      agent = await this.prisma.user.update({
        where: { id: agent.id },
        data: { agencyId: agency.id },
      });
    }

    const token = await this.authService.generateInvitationToken(agent.id);
    const frontendUrl = this.configService.get('frontendUrl', { infer: true });
    const inviteUrl = `${frontendUrl}/invite/${token}`;

    const { subject, html } = tenantInvitationTemplate({
      name: agent.name,
      inviteUrl,
      inviterName: requester.name,
      roleLabel: 'agente',
      expirationDays: INVITATION_EXPIRATION_DAYS,
    });

    await this.mailService.send({ to: agent.email, subject, html });

    return this.toPublicUser(agent);
  }

  /** GET /api/agency/agents — [AGENCY_ADMIN] lista los agentes de la agencia. */
  async listAgents(requester: AuthenticatedUser): Promise<PublicUser[]> {
    const agency = await this.getOwnAgencyOrFail(requester);

    const agents = await this.prisma.user.findMany({
      where: { agencyId: agency.id, role: UserRole.AGENT },
      orderBy: { createdAt: 'asc' },
    });

    return agents.map((agent) => this.toPublicUser(agent));
  }

  /** PATCH /api/agency/agents/:agentId — [AGENCY_ADMIN] activa/desactiva un agente de su agencia. */
  async updateAgentStatus(
    requester: AuthenticatedUser,
    agentId: string,
    dto: UpdateAgentStatusDto,
  ): Promise<PublicUser> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const agent = await this.findAgencyAgentOrFail(agency.id, agentId);

    const updated = await this.prisma.user.update({
      where: { id: agent.id },
      data: { isActive: dto.isActive },
    });

    return this.toPublicUser(updated);
  }

  /**
   * DELETE /api/agency/agents/:agentId — [AGENCY_ADMIN] desasocia y
   * desactiva al agente (nunca borrado físico).
   */
  async removeAgent(requester: AuthenticatedUser, agentId: string): Promise<PublicUser> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const agent = await this.findAgencyAgentOrFail(agency.id, agentId);

    const updated = await this.prisma.user.update({
      where: { id: agent.id },
      data: { isActive: false, agencyId: null },
    });

    return this.toPublicUser(updated);
  }

  /**
   * GET /api/agency/dashboard — [AGENCY_ADMIN, AGENT] dashboard consolidado
   * (sección 8.4). El AGENCY_ADMIN ve toda la agencia; el AGENT ve el mismo
   * shape de respuesta pero con el scope reducido a los inmuebles que tiene
   * asignados (`Property.landlordId === agent.id`, convención de los
   * Bloques 3-4) — sus KPIs, alertas y `propertiesSnapshot` solo cuentan
   * esos inmuebles, y `agents` trae únicamente su propia fila (no puede ver
   * el rendimiento de otros agentes).
   */
  async getDashboard(requester: AuthenticatedUser): Promise<AgencyDashboard> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const propertyWhere = this.buildPropertyScope(requester, agency.id);
    const period = currentPeriod();

    const [
      totalProperties,
      rentedProperties,
      activeContracts,
      expiringContracts,
      monthIncome,
      monthPending,
      monthOverdue,
      overduePaymentsCount,
      openMaintenanceCount,
      pendingBillsCount,
      propertiesWithRelations,
      agents,
    ] = await Promise.all([
      this.prisma.property.count({ where: propertyWhere }),
      this.prisma.property.count({ where: { ...propertyWhere, status: PropertyStatus.RENTED } }),
      this.prisma.contract.count({
        where: { status: ContractStatus.ACTIVE, property: propertyWhere },
      }),
      this.prisma.contract.count({
        where: { status: ContractStatus.EXPIRING_SOON, property: propertyWhere },
      }),
      this.sumPayments(propertyWhere, PaymentStatus.PAID, period),
      this.sumPayments(propertyWhere, PaymentStatus.PENDING, period),
      this.sumPayments(propertyWhere, PaymentStatus.OVERDUE, period),
      this.prisma.payment.count({
        where: { status: PaymentStatus.OVERDUE, contract: { property: propertyWhere } },
      }),
      this.prisma.maintenanceRequest.count({
        where: { status: { not: MaintenanceStatus.SOLVED }, property: propertyWhere },
      }),
      this.prisma.serviceBill.count({
        where: { status: SERVICE_BILL_STATUSES.PENDING, property: propertyWhere },
      }),
      this.prisma.property.findMany({
        where: propertyWhere,
        include: {
          landlord: { select: { id: true, name: true } },
          contracts: {
            where: { status: { in: [...CONTRACT_STATUSES_WITH_PAYMENTS] } },
            include: { payments: { where: { period }, select: { status: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.getAgentsPerformance(requester, agency.id, period),
    ]);

    const occupancyRate =
      totalProperties === 0 ? 0 : this.roundTo1((rentedProperties / totalProperties) * 100);

    const propertiesSnapshot: PropertySnapshotItem[] = propertiesWithRelations.map((property) => ({
      id: property.id,
      name: property.name,
      status: property.status,
      agent: { id: property.landlord.id, name: property.landlord.name },
      paymentStatus: this.resolvePropertyMonthPaymentStatus(property.contracts),
    }));

    return {
      kpis: {
        totalProperties,
        occupancyRate,
        monthIncome,
        monthPending,
        monthOverdue,
        activeContracts,
        expiringContracts,
      },
      propertiesSnapshot,
      alerts: {
        overduePayments: overduePaymentsCount,
        expiringContracts,
        openMaintenance: openMaintenanceCount,
        pendingBills: pendingBillsCount,
      },
      agents,
    };
  }

  /**
   * GET /api/agency/reports/income — [AGENCY_ADMIN] serie mensual de
   * ingresos/pendiente/mora agregados de todos los pagos de la agencia,
   * entre `from` y `to` (`YYYY-MM`, ambos inclusive). Default: últimos 6
   * meses (desde 5 meses atrás hasta el mes actual). Usa `groupBy` de
   * Prisma (una sola query agregada en la BD) en vez de traer cada `Payment`
   * a memoria.
   */
  async getIncomeReport(
    requester: AuthenticatedUser,
    query: IncomeReportQueryDto,
  ): Promise<IncomeReport> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const propertyWhere = this.buildPropertyScope(requester, agency.id);

    const to = query.to ?? currentPeriod();
    const from = query.from ?? shiftPeriod(to, -5);

    if (from > to) {
      throw new BadRequestException('El período "from" no puede ser posterior al período "to"');
    }

    const grouped = await this.prisma.payment.groupBy({
      by: ['period', 'status'],
      where: { period: { gte: from, lte: to }, contract: { property: propertyWhere } },
      _sum: { amount: true },
    });

    const buckets = new Map<string, { paid: number; pending: number; overdue: number }>();
    for (const period of periodsBetween(from, to)) {
      buckets.set(period, { paid: 0, pending: 0, overdue: 0 });
    }

    for (const row of grouped) {
      const bucket = buckets.get(row.period);
      if (!bucket) {
        continue;
      }

      const amount = row._sum.amount ?? 0;
      if (row.status === PaymentStatus.PAID) {
        bucket.paid += amount;
      } else if (row.status === PaymentStatus.PENDING) {
        bucket.pending += amount;
      } else if (row.status === PaymentStatus.OVERDUE) {
        bucket.overdue += amount;
      }
    }

    const series: IncomeReportItem[] = periodsBetween(from, to).map((period) => {
      const bucket = buckets.get(period) ?? { paid: 0, pending: 0, overdue: 0 };
      return { period, ...bucket };
    });

    const totals = series.reduce(
      (acc, item) => ({
        paid: acc.paid + item.paid,
        pending: acc.pending + item.pending,
        overdue: acc.overdue + item.overdue,
      }),
      { paid: 0, pending: 0, overdue: 0 },
    );

    return { from, to, series, totals };
  }

  /**
   * GET /api/agency/reports/occupancy — [AGENCY_ADMIN] conteos por
   * `PropertyStatus` (total y desglosado por ciudad/tipo). Tres `groupBy`
   * de Prisma (uno general, uno por ciudad+estado, uno por tipo+estado):
   * eficiente porque agrega en la BD, no trae cada `Property` a memoria.
   */
  async getOccupancyReport(requester: AuthenticatedUser): Promise<OccupancyReport> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const propertyWhere = this.buildPropertyScope(requester, agency.id);

    const [byStatus, byCityStatus, byTypeStatus] = await Promise.all([
      this.prisma.property.groupBy({
        by: ['status'],
        where: propertyWhere,
        _count: { _all: true },
      }),
      this.prisma.property.groupBy({
        by: ['city', 'status'],
        where: propertyWhere,
        _count: { _all: true },
      }),
      this.prisma.property.groupBy({
        by: ['type', 'status'],
        where: propertyWhere,
        _count: { _all: true },
      }),
    ]);

    const totals = this.buildOccupancyBreakdown(
      byStatus.map((row) => ({ status: row.status, count: row._count._all })),
    );

    const byCity = this.groupOccupancyBreakdown(
      byCityStatus.map((row) => ({ key: row.city, status: row.status, count: row._count._all })),
    );

    const byType = this.groupOccupancyBreakdown(
      byTypeStatus.map((row) => ({ key: row.type, status: row.status, count: row._count._all })),
    );

    return { totals, byCity, byType };
  }

  /**
   * GET /api/agency/reports/delinquency — [AGENCY_ADMIN] mora por inmueble,
   * ordenada por monto descendente. Solo incluye inmuebles con al menos un
   * `Payment` en `OVERDUE` (cualquier período, no solo el mes actual — la
   * mora es acumulada). Se trae la lista de pagos en mora con su `contract`
   * y `tenant` (un solo `findMany` con `include`) y se agrupa por inmueble
   * en memoria: el volumen de pagos en mora de una sola agencia es
   * pequeño, así que esto es más simple y igual de eficiente que un
   * `groupBy` (que no permite traer `tenant.name`/`property.name` junto al
   * agregado).
   */
  async getDelinquencyReport(requester: AuthenticatedUser): Promise<DelinquencyItem[]> {
    const agency = await this.getOwnAgencyOrFail(requester);
    const propertyWhere = this.buildPropertyScope(requester, agency.id);

    const overduePayments = await this.prisma.payment.findMany({
      where: { status: PaymentStatus.OVERDUE, contract: { property: propertyWhere } },
      include: {
        tenant: { select: { name: true } },
        contract: { include: { property: { select: { id: true, name: true } } } },
      },
      orderBy: { dueDate: 'asc' },
    });

    const byProperty = new Map<string, DelinquencyItem>();

    for (const payment of overduePayments) {
      const { property } = payment.contract;
      const existing = byProperty.get(property.id);

      if (!existing) {
        byProperty.set(property.id, {
          propertyId: property.id,
          propertyName: property.name,
          tenantName: payment.tenant.name,
          overdueAmount: payment.amount,
          overdueCount: 1,
          oldestDueDate: payment.dueDate,
        });
        continue;
      }

      existing.overdueAmount += payment.amount;
      existing.overdueCount += 1;
      if (payment.dueDate < existing.oldestDueDate) {
        existing.oldestDueDate = payment.dueDate;
      }
    }

    return Array.from(byProperty.values()).sort((a, b) => b.overdueAmount - a.overdueAmount);
  }

  /** GET /api/agency/reports/agents — [AGENCY_ADMIN] rendimiento por agente. */
  async getAgentsReport(requester: AuthenticatedUser): Promise<AgentPerformance[]> {
    const agency = await this.getOwnAgencyOrFail(requester);
    return this.getAgentsPerformance(requester, agency.id, currentPeriod());
  }

  private async assertNitAvailable(nit: string): Promise<void> {
    const existing = await this.prisma.agency.findUnique({ where: { nit } });
    if (existing) {
      throw new ConflictException('Ya existe una agencia registrada con este NIT');
    }
  }

  private async getOwnAgencyOrFail(requester: AuthenticatedUser): Promise<Agency> {
    if (!requester.agencyId) {
      throw new ForbiddenException('No perteneces a ninguna agencia');
    }

    const agency = await this.prisma.agency.findUnique({ where: { id: requester.agencyId } });

    if (!agency) {
      throw new NotFoundException('La agencia no existe');
    }

    return agency;
  }

  private async findAgencyAgentOrFail(agencyId: string, agentId: string): Promise<User> {
    const agent = await this.prisma.user.findUnique({ where: { id: agentId } });

    if (!agent || agent.agencyId !== agencyId || agent.role !== UserRole.AGENT) {
      throw new NotFoundException('El agente no pertenece a tu inmobiliaria');
    }

    return agent;
  }

  private toPublicUser(user: User): PublicUser {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  // ─── Reportes (Bloque 13) — helpers ────────────────────────────────────

  /**
   * Scope de `Property` según el rol de quien consulta: el `AGENCY_ADMIN`
   * ve toda la agencia; el `AGENT` solo los inmuebles que tiene asignados
   * (`landlordId === agent.id`, mismo campo que usa `PropertiesService` al
   * crear el inmueble — sección 6, Bloques 3-4). Todos los conteos y
   * reportes de este archivo filtran a través de este `where`, ya sea
   * directamente sobre `Property` o anidado (`contract: { property: ... }`,
   * mismo patrón que `PaymentsService.buildRoleWhere`).
   */
  private buildPropertyScope(
    requester: AuthenticatedUser,
    agencyId: string,
  ): Prisma.PropertyWhereInput {
    if (requester.role === UserRole.AGENT) {
      return { agencyId, landlordId: requester.id };
    }

    return { agencyId };
  }

  /** Suma `Payment.amount` con el `status` dado, opcionalmente filtrado por `period`, dentro del scope de inmuebles. */
  private async sumPayments(
    propertyWhere: Prisma.PropertyWhereInput,
    status: PaymentStatus,
    period?: string,
  ): Promise<number> {
    const { _sum } = await this.prisma.payment.aggregate({
      where: {
        status,
        ...(period ? { period } : {}),
        contract: { property: propertyWhere },
      },
      _sum: { amount: true },
    });

    return _sum.amount ?? 0;
  }

  /**
   * Estado de pago del mes de un inmueble para `propertiesSnapshot`: toma
   * el pago del período actual del contrato vigente (`ACTIVE`/
   * `EXPIRING_SOON`) del inmueble. `NONE` si no hay contrato vigente o si
   * aún no se ha generado el cobro del mes.
   */
  private resolvePropertyMonthPaymentStatus(
    contracts: Array<{ payments: Array<{ status: PaymentStatus }> }>,
  ): PropertyMonthPaymentStatus {
    const payment = contracts.flatMap((contract) => contract.payments)[0];

    if (!payment) {
      return 'NONE';
    }

    // `CANCELLED` no forma parte del ciclo "estado de pago del mes" del
    // dashboard (sección 8.4 solo distingue al día/pendiente/en mora) — se
    // trata igual que "sin cobro".
    switch (payment.status) {
      case PaymentStatus.PAID:
        return 'PAID';
      case PaymentStatus.PENDING:
        return 'PENDING';
      case PaymentStatus.OVERDUE:
        return 'OVERDUE';
      default:
        return 'NONE';
    }
  }

  /**
   * Rendimiento por agente (usado por `getDashboard` y por
   * `getAgentsReport`). Si `requester` es un `AGENT`, se restringe a su
   * propia fila (no puede ver el rendimiento de sus compañeros). Una query
   * por agente (`Promise.all`): válido para el volumen esperado — el
   * número de agentes de una inmobiliaria es pequeño (decenas, no miles).
   */
  private async getAgentsPerformance(
    requester: AuthenticatedUser,
    agencyId: string,
    period: string,
  ): Promise<AgentPerformance[]> {
    const agents = await this.prisma.user.findMany({
      where: {
        agencyId,
        role: UserRole.AGENT,
        ...(requester.role === UserRole.AGENT ? { id: requester.id } : {}),
      },
      orderBy: { createdAt: 'asc' },
    });

    return Promise.all(
      agents.map(async (agent) => {
        const propertyWhere: Prisma.PropertyWhereInput = { agencyId, landlordId: agent.id };

        const [assignedProperties, activeContracts, monthIncome, overdueAmount, openMaintenance] =
          await Promise.all([
            this.prisma.property.count({ where: propertyWhere }),
            this.prisma.contract.count({
              where: { status: ContractStatus.ACTIVE, property: propertyWhere },
            }),
            this.sumPayments(propertyWhere, PaymentStatus.PAID, period),
            this.sumPayments(propertyWhere, PaymentStatus.OVERDUE),
            this.prisma.maintenanceRequest.count({
              where: { status: { not: MaintenanceStatus.SOLVED }, property: propertyWhere },
            }),
          ]);

        return {
          agentId: agent.id,
          name: agent.name,
          assignedProperties,
          activeContracts,
          monthIncome,
          overdueAmount,
          openMaintenance,
        };
      }),
    );
  }

  /** Cuenta de `PropertyStatus` → `OccupancyBreakdownItem` con `key` fija en `'total'` (el llamador la sobreescribe si aplica). */
  private buildOccupancyBreakdown(
    rows: Array<{ status: PropertyStatus; count: number }>,
  ): OccupancyBreakdownItem {
    const counts = { available: 0, rented: 0, maintenance: 0 };

    for (const row of rows) {
      if (row.status === PropertyStatus.AVAILABLE) {
        counts.available = row.count;
      } else if (row.status === PropertyStatus.RENTED) {
        counts.rented = row.count;
      } else if (row.status === PropertyStatus.MAINTENANCE) {
        counts.maintenance = row.count;
      }
    }

    const total = counts.available + counts.rented + counts.maintenance;

    return {
      key: 'total',
      total,
      ...counts,
      occupancyRate: total === 0 ? 0 : this.roundTo1((counts.rented / total) * 100),
    };
  }

  /** Agrupa filas `{ key, status, count }` (resultado de un `groupBy` por `city`/`type` + `status`) en un breakdown por `key`, ordenado por `total` descendente. */
  private groupOccupancyBreakdown(
    rows: Array<{ key: string; status: PropertyStatus; count: number }>,
  ): OccupancyBreakdownItem[] {
    const byKey = new Map<string, Array<{ status: PropertyStatus; count: number }>>();

    for (const row of rows) {
      const list = byKey.get(row.key) ?? [];
      list.push({ status: row.status, count: row.count });
      byKey.set(row.key, list);
    }

    return Array.from(byKey.entries())
      .map(([key, statusRows]) => ({ ...this.buildOccupancyBreakdown(statusRows), key }))
      .sort((a, b) => b.total - a.total);
  }

  /** Redondeo a 1 decimal usado por todos los porcentajes de ocupación. */
  private roundTo1(value: number): number {
    return Math.round(value * 10) / 10;
  }
}
