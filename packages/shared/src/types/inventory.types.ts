import type { InventoryItemCondition, InventoryType } from '../constants/enums.constants';
import type { SignatureGps } from './contract.types';

/**
 * Ítem de un acta de inventario, compartido entre frontend y backend.
 * Refleja el modelo `InventoryItem` de prisma/schema.prisma. `photoUrl`
 * siempre llega como URL firmada (regla absoluta #9), nunca el path crudo.
 * `depreciatedValue`/`depreciationRate` solo se completan tras
 * `POST /:id/calculate-depreciation` sobre el acta RETURN correspondiente —
 * viven en los ítems del acta DELIVERY (ver nota de diseño en
 * `apps/api/src/inventory/inventory.service.ts`).
 */
export interface InventoryItem {
  id: string;
  inventoryId: string;
  name: string;
  description: string | null;
  condition: InventoryItemCondition;
  photoUrl: string | null;
  replacementValue: number;
  depreciatedValue: number | null;
  depreciationRate: number | null;
  createdAt: string;
}

/**
 * Acta de inventario (entrega/devolución), compartida entre frontend y
 * backend. Refleja el modelo `Inventory` de prisma/schema.prisma (sin la
 * relación al contrato — para los datos del contrato, usar
 * `GET /api/contracts/:id` con el `contractId` de esta acta, mismo patrón
 * que `ContractDetailView`/`TenantContractView`).
 */
export interface Inventory {
  id: string;
  contractId: string;
  type: InventoryType;
  landlordSignatureSvg: string | null;
  landlordSignatureGps: SignatureGps | null;
  landlordSignedAt: string | null;
  tenantSignatureSvg: string | null;
  tenantSignatureGps: SignatureGps | null;
  tenantSignedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

/** `GET /api/inventory/:id` y `GET /api/inventory/contract/:contractId` — acta con sus ítems. */
export interface InventoryWithItems extends Inventory {
  items: InventoryItem[];
}

/** Payload de `POST /api/inventory` (refleja `CreateInventoryDto`). */
export interface CreateInventoryPayload {
  contractId: string;
  type: InventoryType;
  notes?: string;
}

/** Payload de `POST /api/inventory/:id/items` (refleja `CreateInventoryItemDto`, sin la foto). */
export interface CreateInventoryItemPayload {
  name: string;
  description?: string;
  condition: InventoryItemCondition;
  replacementValue: number;
}

/** Payload de `PATCH /api/inventory/:id/items/:itemId` (refleja `UpdateInventoryItemDto`, sin la foto). */
export interface UpdateInventoryItemPayload {
  name?: string;
  description?: string;
  condition?: InventoryItemCondition;
  replacementValue?: number;
}

/** Payload de `POST /api/inventory/:id/sign` (refleja `SignInventoryDto`). */
export interface SignInventoryPayload {
  signatureSvg: string;
  gps: SignatureGps;
}

/** Respuesta de `POST /api/inventory/:id/calculate-depreciation`. */
export interface DepreciationCalculationResult {
  returnInventoryId: string;
  deliveryInventoryId: string;
  deliveryDate: string;
  returnDate: string;
  items: InventoryItem[];
}
