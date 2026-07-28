import { formatDateShort } from '@llave/shared';
import { toCsv } from '../common/utils/csv.util';
import { AgentPerformance, DelinquencyItem, IncomeReport, OccupancyReport } from './agency.service';

/**
 * Adaptadores CSV de los reportes de `GET /api/agency/reports/*` (sección
 * 10, Bloque 13). Cada uno construye las filas a partir del mismo objeto de
 * dominio que se devuelve como JSON — así el CSV nunca se desincroniza del
 * cálculo real. Encabezados en español colombiano (son el nombre de columna
 * que ve la inmobiliaria al abrir el archivo en Excel/Sheets).
 */

export function incomeReportToCsv(report: IncomeReport): string {
  const rows = report.series.map((item) => [item.period, item.paid, item.pending, item.overdue]);
  rows.push(['TOTAL', report.totals.paid, report.totals.pending, report.totals.overdue]);

  return toCsv(['periodo', 'pagado', 'pendiente', 'mora'], rows);
}

export function occupancyReportToCsv(report: OccupancyReport): string {
  const rows: Array<Array<string | number>> = [
    [
      'total',
      '-',
      report.totals.total,
      report.totals.available,
      report.totals.rented,
      report.totals.maintenance,
      report.totals.occupancyRate,
    ],
    ...report.byCity.map((item) => [
      'ciudad',
      item.key,
      item.total,
      item.available,
      item.rented,
      item.maintenance,
      item.occupancyRate,
    ]),
    ...report.byType.map((item) => [
      'tipo',
      item.key,
      item.total,
      item.available,
      item.rented,
      item.maintenance,
      item.occupancyRate,
    ]),
  ];

  return toCsv(
    [
      'agrupacion',
      'valor',
      'total',
      'disponibles',
      'arrendados',
      'en_mantenimiento',
      'ocupacion_pct',
    ],
    rows,
  );
}

export function delinquencyReportToCsv(report: DelinquencyItem[]): string {
  const rows = report.map((item) => [
    item.propertyId,
    item.propertyName,
    item.tenantName,
    item.overdueAmount,
    item.overdueCount,
    formatDateShort(item.oldestDueDate),
  ]);

  return toCsv(
    ['inmueble_id', 'inmueble', 'arrendatario', 'monto_en_mora', 'pagos_en_mora', 'en_mora_desde'],
    rows,
  );
}

export function agentsReportToCsv(report: AgentPerformance[]): string {
  const rows = report.map((item) => [
    item.agentId,
    item.name,
    item.assignedProperties,
    item.activeContracts,
    item.monthIncome,
    item.overdueAmount,
    item.openMaintenance,
  ]);

  return toCsv(
    [
      'agente_id',
      'nombre',
      'inmuebles_asignados',
      'contratos_activos',
      'ingresos_del_mes',
      'monto_en_mora',
      'mantenimientos_abiertos',
    ],
    rows,
  );
}
