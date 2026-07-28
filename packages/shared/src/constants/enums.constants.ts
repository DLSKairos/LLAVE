/**
 * Espejo exacto de los enums definidos en apps/api/prisma/schema.prisma
 * (sección 5 del documento maestro). No agregar ni quitar valores sin
 * actualizar primero el schema de Prisma.
 */

export const PROPERTY_TYPE = {
  APARTMENT: 'APARTMENT',
  HOUSE: 'HOUSE',
  ROOM: 'ROOM',
  OFFICE: 'OFFICE',
  WAREHOUSE: 'WAREHOUSE',
  LOCAL: 'LOCAL',
} as const;
export type PropertyType = (typeof PROPERTY_TYPE)[keyof typeof PROPERTY_TYPE];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: 'Apartamento',
  HOUSE: 'Casa',
  ROOM: 'Habitación',
  OFFICE: 'Oficina',
  WAREHOUSE: 'Bodega',
  LOCAL: 'Local comercial',
};

export const PROPERTY_STATUS = {
  AVAILABLE: 'AVAILABLE',
  RENTED: 'RENTED',
  MAINTENANCE: 'MAINTENANCE',
} as const;
export type PropertyStatus = (typeof PROPERTY_STATUS)[keyof typeof PROPERTY_STATUS];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  AVAILABLE: 'Disponible',
  RENTED: 'Arrendado',
  MAINTENANCE: 'En mantenimiento',
};

export const SERVICE_MODE = {
  INDEPENDENT: 'INDEPENDENT',
  SHARED_PERSONS: 'SHARED_PERSONS',
  SINGLE: 'SINGLE',
} as const;
export type ServiceMode = (typeof SERVICE_MODE)[keyof typeof SERVICE_MODE];

export const SERVICE_MODE_LABELS: Record<ServiceMode, string> = {
  INDEPENDENT: 'Cada unidad tiene su propio recibo',
  SHARED_PERSONS: 'Un recibo dividido por número de personas',
  SINGLE: 'Un solo inmueble, un solo recibo',
};

export const CONTRACT_STATUS = {
  DRAFT: 'DRAFT',
  SENT: 'SENT',
  SIGNED_BY_TENANT: 'SIGNED_BY_TENANT',
  ACTIVE: 'ACTIVE',
  EXPIRING_SOON: 'EXPIRING_SOON',
  EXPIRED: 'EXPIRED',
  TERMINATED: 'TERMINATED',
} as const;
export type ContractStatus = (typeof CONTRACT_STATUS)[keyof typeof CONTRACT_STATUS];

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  DRAFT: 'Borrador',
  SENT: 'Enviado',
  SIGNED_BY_TENANT: 'Firmado por el arrendatario',
  ACTIVE: 'Activo',
  EXPIRING_SOON: 'Por vencer',
  EXPIRED: 'Vencido',
  TERMINATED: 'Terminado',
};

export const INVENTORY_ITEM_CONDITION = {
  GOOD: 'GOOD',
  REGULAR: 'REGULAR',
  PRE_DAMAGED: 'PRE_DAMAGED',
} as const;
export type InventoryItemCondition =
  (typeof INVENTORY_ITEM_CONDITION)[keyof typeof INVENTORY_ITEM_CONDITION];

export const INVENTORY_ITEM_CONDITION_LABELS: Record<InventoryItemCondition, string> = {
  GOOD: 'Buen estado',
  REGULAR: 'Estado regular',
  PRE_DAMAGED: 'Con daño previo',
};

export const INVENTORY_TYPE = {
  DELIVERY: 'DELIVERY',
  RETURN: 'RETURN',
} as const;
export type InventoryType = (typeof INVENTORY_TYPE)[keyof typeof INVENTORY_TYPE];

export const INVENTORY_TYPE_LABELS: Record<InventoryType, string> = {
  DELIVERY: 'Entrega',
  RETURN: 'Devolución',
};

export const PAYMENT_METHOD = {
  PSE: 'PSE',
  CREDIT_CARD: 'CREDIT_CARD',
  DEBIT_CARD: 'DEBIT_CARD',
  NEQUI: 'NEQUI',
  BANCOLOMBIA: 'BANCOLOMBIA',
} as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PSE: 'PSE',
  CREDIT_CARD: 'Tarjeta de crédito',
  DEBIT_CARD: 'Tarjeta débito',
  NEQUI: 'Nequi',
  BANCOLOMBIA: 'Bancolombia',
};

export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  CANCELLED: 'CANCELLED',
} as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  OVERDUE: 'En mora',
  CANCELLED: 'Cancelado',
};

export const SERVICE_TYPE = {
  WATER: 'WATER',
  ELECTRICITY: 'ELECTRICITY',
  GAS: 'GAS',
  INTERNET: 'INTERNET',
  ADMINISTRATION: 'ADMINISTRATION',
  OTHER: 'OTHER',
} as const;
export type ServiceType = (typeof SERVICE_TYPE)[keyof typeof SERVICE_TYPE];

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  WATER: 'Agua',
  ELECTRICITY: 'Energía',
  GAS: 'Gas',
  INTERNET: 'Internet',
  ADMINISTRATION: 'Administración',
  OTHER: 'Otro',
};

export const MAINTENANCE_URGENCY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
} as const;
export type MaintenanceUrgency = (typeof MAINTENANCE_URGENCY)[keyof typeof MAINTENANCE_URGENCY];

export const MAINTENANCE_URGENCY_LABELS: Record<MaintenanceUrgency, string> = {
  LOW: 'Baja',
  MEDIUM: 'Media',
  HIGH: 'Alta',
};

export const MAINTENANCE_STATUS = {
  REPORTED: 'REPORTED',
  IN_REVIEW: 'IN_REVIEW',
  IN_PROGRESS: 'IN_PROGRESS',
  SOLVED: 'SOLVED',
} as const;
export type MaintenanceStatus = (typeof MAINTENANCE_STATUS)[keyof typeof MAINTENANCE_STATUS];

export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  REPORTED: 'Reportado',
  IN_REVIEW: 'En revisión',
  IN_PROGRESS: 'En progreso',
  SOLVED: 'Solucionado',
};

export const MAINTENANCE_RESPONSIBILITY = {
  TENANT: 'TENANT',
  LANDLORD: 'LANDLORD',
  UNCLEAR: 'UNCLEAR',
} as const;
export type MaintenanceResponsibility =
  (typeof MAINTENANCE_RESPONSIBILITY)[keyof typeof MAINTENANCE_RESPONSIBILITY];

export const MAINTENANCE_RESPONSIBILITY_LABELS: Record<MaintenanceResponsibility, string> = {
  TENANT: 'Arrendatario',
  LANDLORD: 'Arrendador',
  UNCLEAR: 'Por determinar',
};

export const NOTIFICATION_CHANNEL = {
  PUSH: 'PUSH',
  EMAIL: 'EMAIL',
} as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNEL)[keyof typeof NOTIFICATION_CHANNEL];

export const NOTIFICATION_STATUS = {
  PENDING: 'PENDING',
  SENT: 'SENT',
  FAILED: 'FAILED',
} as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUS)[keyof typeof NOTIFICATION_STATUS];
