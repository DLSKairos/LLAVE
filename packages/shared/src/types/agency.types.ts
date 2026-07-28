import type { PropertyStatus } from '../constants/enums.constants';

/**
 * Representación de la agencia inmobiliaria, compartida entre frontend y
 * backend. Refleja el modelo `Agency` de prisma/schema.prisma, sin las
 * relaciones (`members`, `properties`).
 */
export interface Agency {
  id: string;
  name: string;
  nit: string | null;
  logoUrl: string | null;
  phone: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Estado del pago del mes de un inmueble, usado en `propertiesSnapshot` del
 * dashboard (sección 8.4). `NONE` cubre tanto "sin contrato vigente" como
 * "contrato vigente sin cobro generado aún este mes".
 */
export type PropertyMonthPaymentStatus = 'PAID' | 'PENDING' | 'OVERDUE' | 'NONE';

/** Fila de `propertiesSnapshot` en la respuesta de `GET /api/agency/dashboard`. */
export interface AgencyPropertySnapshotItem {
  id: string;
  name: string;
  status: PropertyStatus;
  agent: { id: string; name: string };
  paymentStatus: PropertyMonthPaymentStatus;
}

/** Rendimiento de un agente — usado tanto en `dashboard.agents` como en `reports/agents`. */
export interface AgencyAgentPerformance {
  agentId: string;
  name: string;
  assignedProperties: number;
  activeContracts: number;
  monthIncome: number;
  overdueAmount: number;
  openMaintenance: number;
}

/** Respuesta de `GET /api/agency/dashboard`. */
export interface AgencyDashboard {
  kpis: {
    totalProperties: number;
    /** Porcentaje `RENTED / total`, redondeado a 1 decimal. 0 si no hay inmuebles. */
    occupancyRate: number;
    /** Suma de pagos `PAID` del período actual. */
    monthIncome: number;
    /** Suma de pagos `PENDING` del período actual. */
    monthPending: number;
    /** Suma de pagos `OVERDUE` del período actual. */
    monthOverdue: number;
    activeContracts: number;
    expiringContracts: number;
  };
  propertiesSnapshot: AgencyPropertySnapshotItem[];
  alerts: {
    /** Conteo de TODOS los pagos en mora (cualquier período), no solo el mes actual. */
    overduePayments: number;
    expiringContracts: number;
    openMaintenance: number;
    pendingBills: number;
  };
  agents: AgencyAgentPerformance[];
}

/** Filtros de `GET /api/agency/reports/income` (rango de períodos `YYYY-MM`, ambos opcionales). */
export interface AgencyIncomeReportFilters {
  from?: string;
  to?: string;
}

export interface AgencyIncomeReportItem {
  period: string;
  paid: number;
  pending: number;
  overdue: number;
}

/** Respuesta de `GET /api/agency/reports/income`. */
export interface AgencyIncomeReport {
  from: string;
  to: string;
  series: AgencyIncomeReportItem[];
  totals: { paid: number; pending: number; overdue: number };
}

export interface AgencyOccupancyBreakdown {
  key: string;
  total: number;
  available: number;
  rented: number;
  maintenance: number;
  occupancyRate: number;
}

/** Respuesta de `GET /api/agency/reports/occupancy`. */
export interface AgencyOccupancyReport {
  totals: AgencyOccupancyBreakdown;
  byCity: AgencyOccupancyBreakdown[];
  byType: AgencyOccupancyBreakdown[];
}

/** Fila de `GET /api/agency/reports/delinquency`, ordenada por `overdueAmount` descendente. */
export interface AgencyDelinquencyItem {
  propertyId: string;
  propertyName: string;
  tenantName: string;
  overdueAmount: number;
  overdueCount: number;
  oldestDueDate: string;
}
