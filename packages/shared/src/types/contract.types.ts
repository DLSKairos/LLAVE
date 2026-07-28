import type { ContractStatus } from '../constants/enums.constants';
import type { Property } from './property.types';

/** Coordenadas GPS registradas junto con una firma biométrica (sección 7, Bloque 5). */
export interface SignatureGps {
  lat: number;
  lng: number;
}

/**
 * Representación de un contrato, compartida entre frontend y backend.
 * Refleja el modelo `Contract` de prisma/schema.prisma (sin las relaciones).
 * `pdfUrl` viaja como el path interno del storage — para descargarlo hay que
 * pedir la URL firmada con `GET /:id/pdf` (regla absoluta #9).
 */
export interface Contract {
  id: string;
  status: ContractStatus;
  propertyId: string;
  landlordId: string;
  tenantId: string;
  canon: number;
  startDate: string;
  endDate: string;
  depositAmount: number;
  depositRequired: boolean;
  specialConditions: string | null;
  landlordSignatureSvg: string | null;
  landlordSignatureGps: SignatureGps | null;
  landlordSignedAt: string | null;
  tenantSignatureSvg: string | null;
  tenantSignatureGps: SignatureGps | null;
  tenantSignedAt: string | null;
  documentHash: string | null;
  pdfUrl: string | null;
  contractText: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /api/contracts/:id` — incluye el inmueble relacionado. */
export interface ContractWithProperty extends Contract {
  property: Property;
}

/** Respuesta de `GET /api/contracts`. */
export interface PaginatedContracts {
  items: Contract[];
  total: number;
  page: number;
  limit: number;
}

/** Filtros/paginación de `GET /api/contracts` (refleja `ListContractsQueryDto`). */
export interface ContractFilters {
  status?: ContractStatus;
  page?: number;
  limit?: number;
}

/** Payload de `POST /api/contracts` (refleja `CreateContractDto`). */
export interface CreateContractPayload {
  propertyId: string;
  tenantId: string;
  canon: number;
  startDate: string;
  endDate: string;
  depositAmount?: number;
  depositRequired?: boolean;
  specialConditions?: string;
}

/** Payload de `PATCH /api/contracts/:id` (refleja `UpdateContractDto`). */
export interface UpdateContractPayload {
  canon?: number;
  startDate?: string;
  endDate?: string;
  depositAmount?: number;
  depositRequired?: boolean;
  specialConditions?: string;
  contractText?: string;
}

/** Payload de `POST /api/contracts/:id/sign` (refleja `SignContractDto`). */
export interface SignContractPayload {
  signatureSvg: string;
  gps: SignatureGps;
}

/**
 * Unidad de un contrato usada para dividir recibos de servicios en los modos
 * `SHARED_PERSONS`/`INDEPENDENT` de `Property.serviceMode` (`ServiceUnit` en
 * prisma/schema.prisma, Bloque 9).
 */
export interface ServiceUnit {
  id: string;
  contractId: string;
  unitName: string;
  persons: number;
  createdAt: string;
}

/** Payload de `POST /api/contracts/:id/service-units` (refleja `CreateServiceUnitDto`). */
export interface CreateServiceUnitPayload {
  unitName: string;
  persons: number;
}

/**
 * Payload de `POST /api/contracts/:id/renew` (refleja `RenewContractDto`,
 * Bloque 11). Los tres casos son mutuamente excluyentes desde la UI:
 *  - `{}` (sin body): aplica el IPC configurado automáticamente.
 *  - `{ applyIpc: false }`: mantiene el canon actual, sin ajuste.
 *  - `{ canon }`: usa ese canon explícito (puede superar el tope IPC — el
 *    backend responde con `warning` en ese caso).
 */
export interface RenewContractPayload {
  canon?: number;
  applyIpc?: boolean;
}

/** Respuesta de `POST /api/contracts/:id/renew`: el nuevo contrato DRAFT + advertencia opcional. */
export interface RenewContractResult {
  contract: Contract;
  warning?: string;
}

/**
 * Registro de reajuste de IPC (`IpcRecord` en prisma/schema.prisma, Bloque
 * 11). Se crea al renovar un contrato con ajuste de canon (automático o
 * manual con `canon` explícito) y queda asociado al contrato NUEVO.
 */
export interface IpcRecordItem {
  id: string;
  contractId: string;
  year: number;
  percentage: number;
  previousCanon: number;
  newCanon: number;
  appliedAt: string;
  notifiedAt: string | null;
  createdAt: string;
}
