# LLAVE — Documento Maestro para Claude Code
**by Kairos · DLS Group SAS**
*"Llave en mano, arriendo en paz."*

> Este documento es la fuente de verdad absoluta para construir LLAVE.
> Claude Code debe leerlo completo antes de escribir una sola línea de código.
> Ante cualquier ambigüedad, preguntar antes de asumir.

---

## 0. Contexto del producto

LLAVE es una PWA SaaS colombiana que digitaliza y automatiza la relación entre arrendadores e inquilinos. Reemplaza el caos del WhatsApp, los contratos en Word, los inventarios en papel y las divisiones de servicios a mano.

**Mercado:** Colombia. Español colombiano (tuteo). Moneda: COP formato `1.250.000 COP`.
**Empresa:** Kairos DLS Group SAS.
**Tagline:** "Llave en mano, arriendo en paz."

---

## 1. Stack tecnológico — versiones exactas

| Capa | Tecnología | Versión |
|------|------------|---------|
| Runtime | Node.js | 22 |
| Monorepo | Turborepo | latest |
| Frontend | React + Vite + TypeScript | React 18, Vite 5 |
| Estilos | Tailwind CSS v4 | 4.x |
| Componentes UI | Shadcn/ui + Radix UI | latest |
| Estado servidor | TanStack Query (React Query) | v5 |
| Estado UI local | Zustand | v4 |
| Formularios | React Hook Form + Zod | latest |
| Backend | NestJS + TypeScript | v10 |
| ORM | Prisma | v5 |
| Base de datos | PostgreSQL | vía Supabase |
| Almacenamiento | Supabase Storage | — |
| Autenticación | NestJS + JWT + Refresh Token (cookie httpOnly) | — |
| Pagos | ePayco | SDK oficial |
| IA | Anthropic Claude Sonnet API | claude-sonnet-4-6 |
| Email | Resend | latest |
| Push notifications | Web Push API + web-push (Node) | — |
| Firma digital | Signature Pad | latest |
| Linting | ESLint + Prettier + Husky (pre-commit) | latest |
| Hosting frontend | Vercel | — |
| Hosting backend | Railway | — |

---

## 2. Estructura del monorepo

```
llave/
├── apps/
│   ├── web/                          # PWA — React + Vite
│   │   ├── src/
│   │   │   ├── assets/
│   │   │   ├── components/
│   │   │   │   ├── ui/               # Componentes Shadcn generados
│   │   │   │   ├── common/           # Componentes reutilizables propios
│   │   │   │   ├── landlord/         # Componentes exclusivos del arrendador
│   │   │   │   ├── tenant/           # Componentes exclusivos del arrendatario
│   │   │   │   └── agency/           # Componentes exclusivos de inmobiliaria
│   │   │   ├── hooks/                # Custom hooks
│   │   │   ├── lib/                  # Utilidades, helpers, constantes
│   │   │   ├── pages/                # Páginas por rol
│   │   │   │   ├── auth/
│   │   │   │   ├── landlord/
│   │   │   │   ├── tenant/
│   │   │   │   └── agency/
│   │   │   ├── services/             # Llamadas al API (React Query)
│   │   │   ├── stores/               # Zustand stores
│   │   │   ├── types/                # Tipos TypeScript del frontend
│   │   │   ├── router.tsx            # React Router v6
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── public/
│   │   │   └── manifest.json         # PWA manifest
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── api/                          # Backend — NestJS
│       ├── src/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── properties/
│       │   ├── contracts/
│       │   ├── inventory/
│       │   ├── payments/
│       │   ├── services-bills/
│       │   ├── maintenance/
│       │   ├── notifications/
│       │   ├── reviews/
│       │   ├── agency/
│       │   ├── ai/
│       │   ├── common/
│       │   │   ├── decorators/
│       │   │   ├── guards/
│       │   │   ├── interceptors/
│       │   │   ├── filters/
│       │   │   └── pipes/
│       │   ├── config/
│       │   ├── prisma/
│       │   │   └── prisma.service.ts
│       │   └── main.ts
│       ├── prisma/
│       │   └── schema.prisma
│       └── package.json
│
├── packages/
│   └── shared/                       # Tipos y utilidades compartidos
│       ├── src/
│       │   ├── types/                # Interfaces compartidas frontend/backend
│       │   ├── constants/            # Constantes compartidas (roles, estados, etc.)
│       │   ├── validators/           # Esquemas Zod compartidos
│       │   └── utils/                # Formateo de moneda, fechas, etc.
│       └── package.json
│
├── turbo.json
├── package.json
└── .env.example
```

---

## 3. Convenciones de código

### General
- **TypeScript estricto** en todo el proyecto. Sin `any` explícito.
- **Nombrado en inglés** para código (variables, funciones, clases, archivos). Textos de UI en español colombiano.
- **camelCase** para variables y funciones. **PascalCase** para clases, componentes e interfaces. **kebab-case** para archivos y carpetas. **SCREAMING_SNAKE_CASE** para constantes.

### Frontend (React)
- Un componente por archivo. El archivo lleva el nombre del componente en PascalCase: `PropertyCard.tsx`.
- Los custom hooks empiezan con `use`: `useProperties.ts`, `useContractForm.ts`.
- Los servicios de React Query se definen en `services/` con el patrón: `property.service.ts`.
- Los Zustand stores en `stores/`: `auth.store.ts`, `ui.store.ts`.
- Cada página en `pages/[rol]/[NombrePagina].tsx`.
- Props siempre tipadas con `interface`, nunca `type` para props de componentes.

### Backend (NestJS)
- Un módulo por recurso. Estructura por módulo: `[recurso].module.ts`, `[recurso].controller.ts`, `[recurso].service.ts`, `[recurso].dto.ts`, `[recurso].entity.ts`.
- DTOs validados con `class-validator` y `class-transformer`.
- Guards de roles con decorador `@Roles()` custom.
- Responses siempre envueltas en un interceptor de respuesta estándar:
```json
{ "success": true, "data": {}, "message": "ok" }
{ "success": false, "error": "mensaje", "statusCode": 400 }
```
- Errores manejados con filtro global de excepciones.

### Shared
- Tipos exportados desde `packages/shared/src/types/index.ts`.
- Constantes de roles, estados y enums en `packages/shared/src/constants/`.

---

## 4. Variables de entorno

### `apps/api/.env`
```env
# Base de datos
DATABASE_URL="postgresql://..."

# JWT
JWT_SECRET="..."
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="..."
JWT_REFRESH_EXPIRES_IN="7d"

# Supabase Storage
SUPABASE_URL="..."
SUPABASE_SERVICE_KEY="..."
SUPABASE_BUCKET_NAME="llave-storage"

# ePayco
EPAYCO_PUBLIC_KEY="..."
EPAYCO_PRIVATE_KEY="..."
EPAYCO_P_KEY="..."
EPAYCO_TEST=true

# Anthropic
ANTHROPIC_API_KEY="..."
ANTHROPIC_MODEL="claude-sonnet-4-6"

# Resend
RESEND_API_KEY="..."
RESEND_FROM_EMAIL="noreply@llave.app"

# Web Push
VAPID_PUBLIC_KEY="..."
VAPID_PRIVATE_KEY="..."
VAPID_SUBJECT="mailto:hola@llave.app"

# App
NODE_ENV="development"
PORT=3000
FRONTEND_URL="http://localhost:5173"
CORS_ORIGIN="http://localhost:5173"
```

### `apps/web/.env`
```env
VITE_API_URL="http://localhost:3000"
VITE_EPAYCO_PUBLIC_KEY="..."
VITE_VAPID_PUBLIC_KEY="..."
VITE_SUPABASE_URL="..."
VITE_SUPABASE_ANON_KEY="..."
```

---

## 5. Esquema Prisma completo

```prisma
// apps/api/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── ENUMS ───────────────────────────────────────────────

enum UserRole {
  LANDLORD        // Arrendador individual
  TENANT          // Arrendatario
  AGENCY_ADMIN    // Admin de inmobiliaria
  AGENT           // Agente de inmobiliaria
  PROPERTY_OWNER  // Propietario con acceso de lectura (V3)
}

enum PropertyType {
  APARTMENT
  HOUSE
  ROOM
  OFFICE
  WAREHOUSE
  LOCAL
}

enum PropertyStatus {
  AVAILABLE
  RENTED
  MAINTENANCE
}

enum ServiceMode {
  INDEPENDENT    // Cada unidad tiene su propio recibo
  SHARED_PERSONS // Un recibo dividido por número de personas
  SINGLE         // Un solo inmueble, un solo recibo
}

enum ContractStatus {
  DRAFT
  SENT
  SIGNED_BY_TENANT
  ACTIVE
  EXPIRING_SOON
  EXPIRED
  TERMINATED
}

enum InventoryItemCondition {
  GOOD
  REGULAR
  PRE_DAMAGED
}

enum InventoryType {
  DELIVERY
  RETURN
}

enum PaymentMethod {
  PSE
  CREDIT_CARD
  DEBIT_CARD
  NEQUI
  BANCOLOMBIA
}

enum PaymentStatus {
  PENDING
  PAID
  OVERDUE
  CANCELLED
}

enum ServiceType {
  WATER
  ELECTRICITY
  GAS
  INTERNET
  ADMINISTRATION
  OTHER
}

enum MaintenanceUrgency {
  LOW
  MEDIUM
  HIGH
}

enum MaintenanceStatus {
  REPORTED
  IN_REVIEW
  IN_PROGRESS
  SOLVED
}

enum MaintenanceResponsibility {
  TENANT
  LANDLORD
  UNCLEAR
}

enum NotificationChannel {
  PUSH
  EMAIL
}

enum NotificationStatus {
  PENDING
  SENT
  FAILED
}

// ─── MODELOS ──────────────────────────────────────────────

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String
  phone         String?
  avatarUrl     String?
  role          UserRole
  passwordHash  String?
  isActive      Boolean   @default(true)
  emailVerified Boolean   @default(false)

  // Relaciones
  agencyId      String?
  agency        Agency?   @relation("AgencyMembers", fields: [agencyId], references: [id])

  propertiesAsLandlord  Property[]       @relation("LandlordProperties")
  contractsAsLandlord   Contract[]       @relation("LandlordContracts")
  contractsAsTenant     Contract[]       @relation("TenantContracts")
  payments              Payment[]
  maintenanceReports    MaintenanceRequest[]
  reviewsGiven          TenantReview[]   @relation("ReviewsGiven")
  reviewsReceived       TenantReview[]   @relation("ReviewsReceived")
  notifications         Notification[]
  refreshTokens         RefreshToken[]
  magicLinks            MagicLink[]
  pushSubscriptions     PushSubscription[]

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}

model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
}

model MagicLink {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  used      Boolean  @default(false)
  createdAt DateTime @default(now())
}

model PushSubscription {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  endpoint  String
  p256dh    String
  auth      String
  createdAt DateTime @default(now())
}

model Agency {
  id          String  @id @default(cuid())
  name        String
  nit         String? @unique
  logoUrl     String?
  phone       String?
  address     String?
  isActive    Boolean @default(true)

  members     User[]      @relation("AgencyMembers")
  properties  Property[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Property {
  id          String         @id @default(cuid())
  name        String
  address     String
  city        String
  type        PropertyType
  status      PropertyStatus @default(AVAILABLE)
  photos      String[]
  description String?

  serviceMode       ServiceMode @default(SINGLE)
  serviceUnits      Int         @default(1)

  landlordId  String
  landlord    User       @relation("LandlordProperties", fields: [landlordId], references: [id])

  agencyId    String?
  agency      Agency?    @relation(fields: [agencyId], references: [id])

  contracts   Contract[]
  serviceBills ServiceBill[]
  maintenanceRequests MaintenanceRequest[]
  timeline    TimelineEvent[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model ServiceUnit {
  id          String   @id @default(cuid())
  contractId  String
  contract    Contract @relation(fields: [contractId], references: [id])
  unitName    String
  persons     Int      @default(1)
  createdAt   DateTime @default(now())
}

model Contract {
  id               String         @id @default(cuid())
  status           ContractStatus @default(DRAFT)

  propertyId       String
  property         Property       @relation(fields: [propertyId], references: [id])

  landlordId       String
  landlord         User           @relation("LandlordContracts", fields: [landlordId], references: [id])

  tenantId         String
  tenant           User           @relation("TenantContracts", fields: [tenantId], references: [id])

  canon            Int
  startDate        DateTime
  endDate          DateTime
  depositAmount    Int            @default(0)
  depositRequired  Boolean        @default(true)
  specialConditions String?

  // Firma arrendador
  landlordSignatureSvg  String?
  landlordSignatureGps  Json?
  landlordSignedAt      DateTime?

  // Firma arrendatario
  tenantSignatureSvg    String?
  tenantSignatureGps    Json?
  tenantSignedAt        DateTime?

  documentHash     String?
  pdfUrl           String?
  contractText     String?

  ipcHistory       IpcRecord[]
  payments         Payment[]
  inventory        Inventory[]
  serviceUnits     ServiceUnit[]
  reviews          TenantReview[]

  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}

model IpcRecord {
  id              String   @id @default(cuid())
  contractId      String
  contract        Contract @relation(fields: [contractId], references: [id])
  year            Int
  percentage      Float
  previousCanon   Int
  newCanon        Int
  appliedAt       DateTime
  notifiedAt      DateTime?
  createdAt       DateTime @default(now())
}

model Inventory {
  id          String        @id @default(cuid())
  contractId  String
  contract    Contract      @relation(fields: [contractId], references: [id])
  type        InventoryType

  landlordSignatureSvg  String?
  landlordSignatureGps  Json?
  landlordSignedAt      DateTime?
  tenantSignatureSvg    String?
  tenantSignatureGps    Json?
  tenantSignedAt        DateTime?

  notes       String?
  items       InventoryItem[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model InventoryItem {
  id                String                 @id @default(cuid())
  inventoryId       String
  inventory         Inventory              @relation(fields: [inventoryId], references: [id])
  name              String
  description       String?
  condition         InventoryItemCondition
  photoUrl          String?
  replacementValue  Int
  depreciatedValue  Int?
  depreciationRate  Float?
  createdAt         DateTime               @default(now())
}

model Payment {
  id                  String        @id @default(cuid())
  contractId          String
  contract            Contract      @relation(fields: [contractId], references: [id])
  tenantId            String
  tenant              User          @relation(fields: [tenantId], references: [id])
  amount              Int
  period              String
  dueDate             DateTime
  method              PaymentMethod?
  status              PaymentStatus @default(PENDING)
  epaycoTransactionId String?
  receiptUrl          String?
  receiptNumber       Int
  paidAt              DateTime?
  createdAt           DateTime      @default(now())
  updatedAt           DateTime      @updatedAt
}

model ServiceBill {
  id            String      @id @default(cuid())
  propertyId    String
  property      Property    @relation(fields: [propertyId], references: [id])
  serviceType   ServiceType
  photoUrl      String
  totalAmount   Int
  dueDate       DateTime
  billingPeriod String

  aiCompany     String?
  aiAmount      Int?
  aiDueDate     DateTime?
  aiPeriod      String?
  aiConfidence  Float?

  splits        ServiceBillSplit[]

  status        String      @default("pending")
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt
}

model ServiceBillSplit {
  id            String      @id @default(cuid())
  serviceBillId String
  serviceBill   ServiceBill @relation(fields: [serviceBillId], references: [id])
  tenantId      String
  unitName      String
  persons       Int
  amount        Int
  notifiedAt    DateTime?
  createdAt     DateTime    @default(now())
}

model MaintenanceRequest {
  id              String                    @id @default(cuid())
  propertyId      String
  property        Property                  @relation(fields: [propertyId], references: [id])
  reportedById    String
  reportedBy      User                      @relation(fields: [reportedById], references: [id])
  photos          String[]
  description     String
  urgencyReported MaintenanceUrgency
  status          MaintenanceStatus         @default(REPORTED)

  aiDiagnosis           String?
  aiUrgencyAdjusted     MaintenanceUrgency?
  aiUrgencyReason       String?
  aiPossibleCause       String?
  aiResponsibility      MaintenanceResponsibility?
  aiTechnicianType      String?
  aiSolutions           Json?
  aiAnalyzedAt          DateTime?

  statusHistory   MaintenanceStatusHistory[]

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model MaintenanceStatusHistory {
  id            String             @id @default(cuid())
  requestId     String
  request       MaintenanceRequest @relation(fields: [requestId], references: [id])
  status        MaintenanceStatus
  updatedById   String
  note          String?
  createdAt     DateTime           @default(now())
}

model TenantReview {
  id                  String   @id @default(cuid())
  contractId          String
  contract            Contract @relation(fields: [contractId], references: [id])
  landlordId          String
  landlord            User     @relation("ReviewsGiven", fields: [landlordId], references: [id])
  tenantId            String
  tenant              User     @relation("ReviewsReceived", fields: [tenantId], references: [id])
  paymentScore        Int
  careScore           Int
  communicationScore  Int
  averageScore        Float
  comment             String?
  createdAt           DateTime @default(now())
}

model Notification {
  id            String              @id @default(cuid())
  userId        String
  user          User                @relation(fields: [userId], references: [id])
  type          String
  channel       NotificationChannel
  title         String
  body          String
  relatedEntity String?
  relatedId     String?
  status        NotificationStatus  @default(PENDING)
  sentAt        DateTime?
  readAt        DateTime?
  createdAt     DateTime            @default(now())
}

model TimelineEvent {
  id          String   @id @default(cuid())
  propertyId  String
  property    Property @relation(fields: [propertyId], references: [id])
  type        String
  title       String
  description String?
  metadata    Json?
  occurredAt  DateTime
  createdAt   DateTime @default(now())
}
```

---

## 6. Roles y permisos

### Roles del sistema

| Rol | Descripción |
|-----|-------------|
| `LANDLORD` | Arrendador individual. Crea y gestiona sus inmuebles. |
| `TENANT` | Arrendatario. Registrado por el arrendador. Acceso gratuito. |
| `AGENCY_ADMIN` | Admin de inmobiliaria. Ve y gestiona todo dentro de su agencia. |
| `AGENT` | Agente de inmobiliaria. Gestiona el subconjunto de inmuebles asignados. |

### Matriz de permisos por recurso

| Recurso | LANDLORD | TENANT | AGENCY_ADMIN | AGENT |
|---------|----------|--------|--------------|-------|
| Crear inmueble | ✓ propios | ✗ | ✓ agencia | ✓ asignados |
| Ver inmueble | ✓ propios | ✓ contrato activo | ✓ agencia | ✓ asignados |
| Crear contrato | ✓ propios | ✗ | ✓ agencia | ✓ asignados |
| Firmar contrato | ✓ | ✓ | ✓ | ✓ |
| Ver pagos | ✓ propios | ✓ propios | ✓ agencia | ✓ asignados |
| Pagar | ✗ | ✓ | ✗ | ✗ |
| Subir recibo servicio | ✓ | ✓ | ✓ | ✓ |
| Reportar mantenimiento | ✓ | ✓ | ✓ | ✓ |
| Ver análisis IA | ✓ | ✓ | ✓ | ✓ |
| Gestionar agencia | ✗ | ✗ | ✓ | ✗ |
| Invitar agentes | ✗ | ✗ | ✓ | ✗ |
| Ver reportes consolidados | ✗ | ✗ | ✓ | ✗ |

### Implementación en NestJS

```typescript
// Decorator de roles
@Roles(UserRole.LANDLORD, UserRole.AGENCY_ADMIN)
@UseGuards(JwtAuthGuard, RolesGuard)

// Guard verifica que el recurso pertenezca al usuario
// Ejemplo: un LANDLORD solo puede ver sus propios inmuebles
// Un AGENT solo puede ver los inmuebles de su agencia que tenga asignados
```

---

## 7. Endpoints del API

### Auth — `/api/auth`

```
POST   /register              → Registrar usuario (email + password + rol)
POST   /login                 → Login → devuelve accessToken + refreshToken (cookie)
POST   /logout                → Invalida refreshToken
POST   /refresh               → Renueva accessToken usando refreshToken
POST   /magic-link/request    → Envía magic link al email
POST   /magic-link/verify     → Verifica token del magic link
POST   /forgot-password       → Solicitar reset de contraseña
POST   /reset-password        → Cambiar contraseña con token
GET    /me                    → Perfil del usuario autenticado
PATCH  /me                    → Actualizar perfil
```

### Users — `/api/users`

```
GET    /                      → [AGENCY_ADMIN] Listar usuarios de la agencia
GET    /:id                   → Ver usuario por id
PATCH  /:id                   → Actualizar usuario
DELETE /:id                   → Desactivar usuario
POST   /invite-tenant         → [LANDLORD, AGENT] Invitar arrendatario por email
```

### Properties — `/api/properties`

```
POST   /                      → Crear inmueble
GET    /                      → Listar inmuebles propios (o de agencia)
GET    /:id                   → Ver detalle de inmueble
PATCH  /:id                   → Actualizar inmueble
DELETE /:id                   → Eliminar inmueble (solo si sin contratos activos)
POST   /:id/photos            → Subir fotos (Supabase Storage)
DELETE /:id/photos/:photoUrl  → Eliminar foto
GET    /:id/timeline          → Ver línea de tiempo del inmueble
```

### Contracts — `/api/contracts`

```
POST   /                      → Crear contrato (genera texto con IA)
GET    /                      → Listar contratos propios
GET    /:id                   → Ver detalle de contrato
PATCH  /:id                   → Actualizar contrato en borrador
POST   /:id/send              → Enviar al arrendatario para firma
POST   /:id/sign              → Firmar contrato (arrendador o arrendatario)
POST   /:id/generate-pdf      → Generar PDF firmado
GET    /:id/pdf               → Descargar PDF del contrato
POST   /:id/renew             → Iniciar renovación (calcula IPC automáticamente)
POST   /:id/terminate         → Terminar contrato anticipadamente
```

### Inventory — `/api/inventory`

```
POST   /                         → Crear acta de entrega o devolución
GET    /contract/:contractId      → Ver inventarios de un contrato
GET    /:id                       → Ver acta completa con ítems
POST   /:id/items                 → Agregar ítem al inventario
PATCH  /:id/items/:itemId         → Actualizar ítem
DELETE /:id/items/:itemId         → Eliminar ítem
POST   /:id/sign                  → Firmar acta (arrendador o arrendatario)
POST   /:id/calculate-depreciation → Calcular depreciación al momento de devolución
```

### Payments — `/api/payments`

```
POST   /generate                  → [LANDLORD] Generar cobro mensual manual
GET    /                          → Listar pagos (filtro por contrato, estado, período)
GET    /:id                       → Ver detalle de pago
POST   /:id/pay                   → [TENANT] Iniciar pago con ePayco
POST   /epayco/webhook            → Webhook de confirmación ePayco (público)
GET    /:id/receipt               → Descargar recibo en PDF
POST   /generate-bulk             → [AGENCY_ADMIN] Generar cobros masivos
```

### Service Bills — `/api/service-bills`

```
POST   /                          → Subir foto de recibo (OCR con IA)
GET    /property/:propertyId      → Listar recibos de un inmueble
GET    /:id                       → Ver detalle de recibo con análisis IA
PATCH  /:id                       → Corregir datos extraídos por IA
POST   /:id/split                 → Dividir recibo entre unidades
POST   /:id/notify                → Notificar a arrendatarios su parte
```

### Maintenance — `/api/maintenance`

```
POST   /                          → Reportar daño con foto (análisis IA automático)
GET    /property/:propertyId      → Listar reportes de un inmueble
GET    /:id                       → Ver reporte completo con análisis IA
PATCH  /:id/status                → Actualizar estado del reporte
POST   /:id/photos                → Agregar fotos adicionales
```

### Reviews — `/api/reviews`

```
POST   /                          → [LANDLORD] Calificar arrendatario al terminar contrato
GET    /tenant/:tenantId          → Ver perfil de calificaciones de un arrendatario
GET    /contract/:contractId      → Ver reseña de un contrato específico
```

### Notifications — `/api/notifications`

```
GET    /                          → Listar notificaciones del usuario autenticado
PATCH  /:id/read                  → Marcar como leída
PATCH  /read-all                  → Marcar todas como leídas
POST   /push/subscribe            → Registrar suscripción push del navegador
DELETE /push/unsubscribe          → Eliminar suscripción push
```

### Agency — `/api/agency`

```
POST   /                          → Crear agencia (al registrarse como AGENCY_ADMIN)
GET    /                          → Ver datos de la agencia propia
PATCH  /                          → Actualizar datos de la agencia
POST   /invite-agent              → Invitar agente por email
GET    /agents                    → Listar agentes de la agencia
PATCH  /agents/:agentId           → Actualizar agente (activar/desactivar)
DELETE /agents/:agentId           → Eliminar agente
GET    /dashboard                 → Dashboard consolidado de la agencia
```

### AI — `/api/ai` (interno, llamado desde otros servicios)

```
POST   /generate-contract         → Genera texto del contrato
POST   /analyze-service-bill      → OCR + análisis de recibo de servicio
POST   /analyze-maintenance       → Análisis de foto de daño
POST   /calculate-depreciation    → Calcula depreciación de inventario
```

---

## 8. Pantallas del frontend por rol

### 8.1 Pantallas de autenticación (todos los roles)

**`/login`**
- Formulario email + password
- Botón Google OAuth
- Link "Ingresar con magic link"
- Link "¿Olvidaste tu contraseña?"

**`/register`**
- Formulario: nombre, email, password, teléfono
- Selector de rol: "Soy arrendador", "Soy inmobiliaria"
- (El rol de arrendatario se asigna por invitación, no por registro libre)

**`/magic-link`**
- Campo de email
- Confirmación de envío
- Pantalla de verificación del link

**`/forgot-password`** y **`/reset-password`**

**`/invite/[token]`**
- Pantalla de aceptación de invitación para arrendatario
- Formulario de creación de cuenta

---

### 8.2 Pantallas del Arrendador — `/landlord`

**`/landlord/dashboard`** — Home principal
- Resumen: total inmuebles, inmuebles al día, en mora, próximos a vencer contrato
- Lista rápida de inmuebles con estado de pago del mes
- Alertas activas (contratos por vencer, mantenimientos sin resolver, servicios pendientes)
- Accesos rápidos: "Agregar inmueble", "Registrar pago", "Ver reportes"

**`/landlord/properties`** — Lista de inmuebles
- Grid/lista de inmuebles con foto, nombre, tipo, estado, canon mensual, estado de pago
- Filtros: tipo, estado, ciudad
- Botón "Agregar inmueble"

**`/landlord/properties/new`** — Crear inmueble
- Paso 1: Información básica (nombre, dirección, ciudad, tipo)
- Paso 2: Fotos (upload múltiple a Supabase Storage)
- Paso 3: Configuración de servicios (modo: único, independiente, compartido por personas)
- Paso 4: Confirmación y guardar

**`/landlord/properties/[id]`** — Detalle del inmueble
- Header con foto principal, nombre, dirección, tipo, estado
- Tabs: Contrato activo · Pagos · Inventario · Servicios · Mantenimiento · Línea de tiempo
- Cada tab muestra el módulo correspondiente

**`/landlord/properties/[id]/edit`** — Editar inmueble

**`/landlord/contracts/new`** — Crear contrato
- Paso 1: Seleccionar inmueble
- Paso 2: Datos del arrendatario (buscar existente o invitar nuevo)
- Paso 3: Condiciones (canon, fechas, depósito, condiciones especiales)
- Paso 4: Vista previa del contrato generado por IA (editable)
- Paso 5: Enviar para firma

**`/landlord/contracts/[id]`** — Detalle del contrato
- Estado del contrato con timeline de firma
- Datos del contrato
- Botón de firma biométrica (si está pendiente)
- Botón de descarga del PDF
- Acceso al inventario de entrega
- Botón de renovación (si está próximo a vencer)

**`/landlord/inventory/new/[contractId]`** — Crear acta de entrega
- Lista de ítems con nombre, condición, foto, precio de reposición
- Botón "Agregar ítem"
- Resumen del inventario
- Botón de firma biométrica (canvas de firma)
- Registro automático de GPS y timestamp

**`/landlord/payments`** — Gestión de pagos
- Lista de todos los pagos con filtros (mes, estado, inmueble)
- Indicadores: total recibido, total pendiente, total en mora
- Por cada pago: estado, fecha, monto, inmueble, arrendatario, acciones

**`/landlord/maintenance`** — Reportes de mantenimiento
- Lista de todos los reportes con filtro por inmueble, urgencia, estado
- Por cada reporte: foto thumbnail, diagnóstico IA resumido, urgencia, estado, inmueble

**`/landlord/maintenance/[id]`** — Detalle del reporte
- Fotos del daño
- Análisis IA completo: diagnóstico, urgencia, causa, técnico, soluciones con costos
- Disclaimer visible
- Timeline de estados
- Botón de actualizar estado

**`/landlord/service-bills`** — Recibos de servicios
- Lista de recibos subidos con estado y análisis

**`/landlord/service-bills/new`** — Subir recibo
- Selector de inmueble
- Upload de foto
- Resultado del análisis IA (editable)
- Configuración de división si aplica
- Botón "Notificar arrendatarios"

**`/landlord/notifications`** — Centro de notificaciones

**`/landlord/profile`** — Perfil y configuración de cuenta

---

### 8.3 Pantallas del Arrendatario — `/tenant`

**`/tenant/dashboard`** — Home principal
- Card principal: días restantes para el próximo pago + monto
- Estado del pago del mes: "Al día ✓" / "Pendiente" / "En mora desde hace X días"
- Historial reciente de pagos (últimos 3)
- Alertas de servicios públicos con valores y fechas
- Reportes de mantenimiento activos

**`/tenant/payments`** — Mis pagos
- Historial completo de pagos con recibos descargables
- Estado de cada pago con fecha y método

**`/tenant/payments/[id]/pay`** — Pagar arriendo
- Resumen del cobro: monto, período, inmueble
- Selector de método: PSE / Nequi / Bancolombia / Tarjeta
- Integración ePayco
- Confirmación y recibo

**`/tenant/service-bills`** — Mis servicios
- Lista de recibos de servicios con el valor que me corresponde pagar
- Estado de cada servicio: pendiente / pagado
- Botón "Subir recibo" (si el inmueble tiene servicios a cargo del arrendatario)

**`/tenant/service-bills/new`** — Subir recibo de servicio
- Upload de foto del recibo
- Resultado del análisis IA para revisión

**`/tenant/maintenance`** — Mis reportes
- Lista de reportes de mantenimiento con estado
- Botón "Reportar daño"

**`/tenant/maintenance/new`** — Reportar daño
- Upload de fotos
- Descripción del problema
- Selector de urgencia inicial
- Enviar (la IA analiza automáticamente)

**`/tenant/maintenance/[id]`** — Detalle del reporte
- Fotos
- Análisis IA con diagnóstico y soluciones
- Estado actual con timeline
- Botón actualizar estado (solo el que recibe el servicio)

**`/tenant/contract`** — Mi contrato
- Datos del contrato activo
- Estado de firma
- Botón de firma biométrica si está pendiente
- Descarga del PDF

**`/tenant/profile`** — Perfil
- Ver calificaciones recibidas de contratos anteriores
- Compartir perfil de arrendatario verificado

**`/tenant/notifications`** — Notificaciones

---

### 8.4 Pantallas de Inmobiliaria — `/agency`

**`/agency/dashboard`** — Dashboard consolidado
- KPIs: total inmuebles, ocupación, ingresos del mes, mora actual
- Lista de inmuebles con estados en tiempo real
- Agentes activos con número de inmuebles asignados
- Alertas críticas

**`/agency/properties`** — Todos los inmuebles
- Igual que el arrendador pero con filtro adicional por agente

**`/agency/agents`** — Gestión de agentes
- Lista de agentes con nombre, email, inmuebles asignados, estado
- Botón "Invitar agente"
- Acción: activar/desactivar agente

**`/agency/reports`** — Reportes consolidados
- Ingresos por período
- Tasa de ocupación
- Mora por inmueble
- Rendimiento por agente

**`/agency/settings`** — Configuración de la agencia
- Datos de la agencia (nombre, NIT, logo, teléfono)

---

## 9. Integraciones externas — flujos exactos

### 9.1 ePayco

```
1. Frontend llama a POST /api/payments/:id/pay con el método seleccionado
2. Backend crea la referencia de pago en ePayco con el monto y los datos
3. Backend devuelve la URL de checkout de ePayco al frontend
4. Frontend redirige al checkout de ePayco
5. Usuario completa el pago en ePayco
6. ePayco llama al webhook POST /api/payments/epayco/webhook
7. Backend verifica la firma del webhook con EPAYCO_P_KEY
8. Si el pago es exitoso: actualiza el Payment a PAID, genera recibo PDF,
   sube el PDF a Supabase Storage, envía notificación push + email a ambas partes
9. Frontend polling cada 3 segundos para verificar el estado del pago
```

### 9.2 Supabase Storage

```
Buckets:
- llave-storage/properties/[propertyId]/         → Fotos de inmuebles
- llave-storage/contracts/[contractId]/          → PDFs de contratos
- llave-storage/inventory/[inventoryId]/         → Fotos de inventario
- llave-storage/maintenance/[requestId]/         → Fotos de mantenimiento
- llave-storage/service-bills/[billId]/          → Fotos de recibos
- llave-storage/receipts/[paymentId]/            → Recibos de pago PDF

Acceso: archivos privados — el backend genera URLs firmadas con expiración
de 1 hora para que el frontend los acceda.
```

### 9.3 Claude Sonnet API — prompts exactos por módulo

**Generación de contrato:**
```
System: Eres un asistente legal especializado en derecho de arrendamiento 
colombiano. Genera contratos según la Ley 820 de 2003 y el Código Civil 
colombiano. Responde SOLO con el texto del contrato, sin explicaciones.

User: Genera un contrato de arrendamiento con estos datos: [JSON con datos]
```

**OCR de recibo de servicios:**
```
System: Eres un asistente de extracción de datos. Analiza la imagen del 
recibo de servicio público y extrae los datos. Responde SOLO con JSON válido, 
sin backticks ni explicaciones:
{"company": string, "amount": number, "dueDate": "YYYY-MM-DD", 
 "period": string, "confidence": number}

User: [imagen en base64]
```

**Análisis de mantenimiento:**
```
System: Eres un técnico experto en mantenimiento de inmuebles residenciales 
en Colombia. Analiza la foto del daño reportado. Responde SOLO con JSON válido:
{"diagnosis": string, "urgencyAdjusted": "LOW|MEDIUM|HIGH", 
 "urgencyReason": string, "possibleCause": string, 
 "responsibility": "TENANT|LANDLORD|UNCLEAR",
 "technicianType": string,
 "solutions": [{"description": string, "complexity": string, 
                "costMin": number, "costMax": number}]}
Todos los costos en COP. Máximo 3 soluciones.

User: Descripción del problema: [texto]. [imagen en base64]
```

**Cálculo de depreciación:**
```
System: Calcula la depreciación de ítems de inventario. Usa depreciación 
lineal. Responde SOLO con JSON: 
[{"itemId": string, "originalValue": number, "depreciatedValue": number, 
  "depreciationRate": number, "monthsElapsed": number}]

User: [JSON con lista de ítems y fechas]
```

### 9.4 Resend — emails transaccionales

```
Templates necesarios:
- welcome:              Bienvenida tras registro
- magic-link:           Link de acceso sin contraseña
- tenant-invitation:    Invitación al arrendatario
- contract-sent:        Contrato listo para firmar
- contract-signed:      Contrato firmado por ambas partes (con PDF adjunto)
- payment-reminder:     Recordatorio de pago próximo
- payment-overdue:      Aviso de mora
- payment-confirmed:    Pago recibido (con recibo adjunto)
- maintenance-report:   Nuevo reporte de mantenimiento
- ipc-notification:     Aviso de incremento IPC
```

### 9.5 Web Push

```
1. Frontend solicita permiso de notificaciones al usuario
2. Si acepta, obtiene el objeto PushSubscription del Service Worker
3. Envía el objeto a POST /api/notifications/push/subscribe
4. Backend guarda el endpoint, p256dh y auth en PushSubscription
5. Para enviar notificación: el servicio de notificaciones usa web-push
   con las VAPID keys para enviar al endpoint del usuario
6. El Service Worker del PWA recibe y muestra la notificación
```

---

## 10. Orden de construcción para Claude Code

Claude Code debe construir en este orden exacto. No avanzar al siguiente bloque sin terminar el anterior.

### Bloque 1 — Fundación del monorepo
```
1. Inicializar Turborepo con la estructura de carpetas definida
2. Configurar ESLint + Prettier + Husky en la raíz
3. Configurar packages/shared con tipos base y constantes
4. Configurar apps/api: NestJS + Prisma + conexión a Supabase
5. Ejecutar migración inicial del schema Prisma completo
6. Configurar apps/web: React + Vite + Tailwind v4 + Shadcn/ui
7. Configurar PWA manifest y Service Worker base
8. Verificar que `turbo dev` levanta ambas apps sin errores
```

### Bloque 2 — Autenticación completa
```
1. Backend: módulo auth completo (register, login, logout, refresh, me)
2. Backend: JWT strategy + Refresh token strategy + Guards de roles
3. Backend: magic link (generar, enviar con Resend, verificar)
4. Backend: forgot/reset password
5. Frontend: páginas de login, register, magic link, forgot/reset
6. Frontend: AuthStore (Zustand) con manejo de tokens
7. Frontend: PrivateRoute por rol
8. Frontend: interceptor de Axios para refresh automático
9. Probar el ciclo completo: registro → login → refresh → logout
```

### Bloque 3 — Gestión de usuarios y agencia
```
1. Backend: módulo users (CRUD, invitar arrendatario)
2. Backend: módulo agency (crear, gestionar agentes)
3. Frontend: páginas de perfil de usuario
4. Frontend: páginas de gestión de agencia (admin + agentes)
5. Frontend: flujo de aceptación de invitación de arrendatario
```

### Bloque 4 — Inmuebles
```
1. Backend: módulo properties (CRUD + upload fotos a Supabase Storage)
2. Frontend: lista de inmuebles con filtros
3. Frontend: formulario de creación (4 pasos)
4. Frontend: detalle del inmueble con tabs vacíos
5. Frontend: edición de inmueble
```

### Bloque 5 — Contratos
```
1. Backend: módulo AI — endpoint generate-contract (Claude API)
2. Backend: módulo contracts (CRUD, send, sign, generate-pdf, renew, terminate)
3. Backend: generación de PDF con pdfkit o similar
4. Backend: firma biométrica (guardar SVG + GPS + timestamp)
5. Frontend: formulario de creación de contrato (5 pasos)
6. Frontend: vista previa del contrato generado por IA
7. Frontend: canvas de firma biométrica (Signature Pad)
8. Frontend: detalle del contrato con estados
9. Frontend: descarga de PDF
10. Probar ciclo completo: crear → enviar → firmar → PDF generado
```

### Bloque 6 — Inventario y acta de entrega
```
1. Backend: módulo inventory (CRUD ítems, sign, calculate-depreciation)
2. Backend: módulo AI — endpoint calculate-depreciation
3. Frontend: formulario de creación de acta con ítems
4. Frontend: upload de fotos por ítem
5. Frontend: canvas de firma biométrica del acta
6. Frontend: vista del acta con depreciación calculada al devolver
```

### Bloque 7 — Pagos con ePayco
```
1. Backend: módulo payments (generate, webhook, receipt)
2. Backend: integración ePayco (checkout + webhook verification)
3. Backend: generación de recibo PDF numerado
4. Backend: envío del recibo por email (Resend) y notificación push
5. Frontend: pantalla de pago del arrendatario
6. Frontend: integración checkout ePayco
7. Frontend: historial de pagos con recibos descargables
8. Frontend: panel de pagos del arrendador
9. Probar ciclo completo en sandbox: generar cobro → pagar → recibo enviado
```

### Bloque 8 — Notificaciones
```
1. Backend: módulo notifications (push + email)
2. Backend: Service Worker en el frontend para Web Push
3. Backend: registro de suscripciones push
4. Backend: job scheduler (cron) para alertas automáticas:
   - Recordatorio 10 días antes del vencimiento
   - Alerta el día del vencimiento
   - Alerta de mora a los 3 días
   - Recordatorio diario en mora
   - Alerta 30 días antes de vencimiento de contrato
5. Frontend: centro de notificaciones
6. Frontend: solicitud de permiso push al hacer login
```

### Bloque 9 — Servicios públicos con OCR
```
1. Backend: módulo AI — endpoint analyze-service-bill
2. Backend: módulo service-bills (upload, OCR, split, notify)
3. Frontend: pantalla de subir recibo con preview
4. Frontend: resultado del análisis IA editable
5. Frontend: configuración de división entre unidades
6. Frontend: lista de recibos del arrendador
7. Frontend: vista del arrendatario con su parte del servicio
```

### Bloque 10 — Mantenimiento con análisis IA
```
1. Backend: módulo AI — endpoint analyze-maintenance
2. Backend: módulo maintenance (CRUD, status, fotos)
3. Frontend: formulario de reporte con upload de fotos
4. Frontend: vista del análisis IA completo con disclaimer
5. Frontend: timeline de estados del reporte
6. Frontend: lista de reportes del arrendador y del arrendatario
```

### Bloque 11 — IPC automático
```
1. Backend: cron job mensual que revisa contratos que vencen en 30 días
2. Backend: consulta del IPC del DANE (endpoint o valor manual configurable)
3. Backend: cálculo del nuevo canon y notificación al arrendador
4. Backend: flujo de confirmación + generación de adenda
5. Frontend: pantalla de confirmación de renovación con IPC
6. Frontend: historial de IPC en el detalle del contrato
```

### Bloque 12 — Reseñas y línea de tiempo
```
1. Backend: módulo reviews (crear, ver por arrendatario)
2. Backend: módulo timeline (registrar eventos automáticamente en cada acción)
3. Frontend: formulario de calificación del arrendatario
4. Frontend: perfil público del arrendatario con calificaciones
5. Frontend: línea de tiempo del inmueble (tab en detalle del inmueble)
```

### Bloque 13 — Dashboard de inmobiliaria
```
1. Backend: endpoints de reportes consolidados para AGENCY_ADMIN
2. Frontend: dashboard con KPIs y gráficas
3. Frontend: filtros por agente en listas
4. Frontend: reportes exportables
```

### Bloque 14 — Polish y PWA
```
1. Revisar responsive en todas las pantallas
2. Configurar PWA: install prompt, offline fallback, caché de assets
3. Optimizar imágenes y lazy loading
4. Revisar accesibilidad básica (aria-labels, contraste)
5. Revisar todos los mensajes de error y estados vacíos
6. Confirmar que todos los emails se envían correctamente
7. Confirmar que las notificaciones push funcionan en móvil
```

---

## 11. Reglas absolutas para Claude Code

1. **No inventar campos** en el schema Prisma. Si algo falta, preguntar.
2. **No cambiar el stack** definido. Si hay una razón técnica válida, plantearla antes de cambiar.
3. **No saltarse el orden de construcción.** Cada bloque depende del anterior.
4. **Todos los textos de UI en español colombiano con tuteo.** Sin voseo.
5. **Moneda siempre en formato `1.250.000 COP`.** Usar la función de formato en `packages/shared/utils`.
6. **Nunca exponer el JWT en localStorage.** Solo en memoria (Zustand) y el refresh token en cookie httpOnly.
7. **Siempre validar los webhooks de ePayco** con la firma antes de procesar el pago.
8. **Siempre incluir el disclaimer de IA** en todos los análisis mostrados al usuario.
9. **Las URLs de Supabase Storage siempre firmadas** con expiración — nunca públicas directas.
10. **Los errores del API siempre en el formato estándar** definido en la sección de convenciones.
11. **Cada acción relevante registra un TimelineEvent** en la base de datos.
12. **Los roles se validan en el backend, nunca solo en el frontend.** El frontend oculta UI, el backend rechaza la petición.

---

## 12. Lo que NO se construye en esta versión

- WhatsApp Business API (V2)
- App nativa React Native / Expo (V2)
- Reporte a centrales de riesgo DataCrédito (V3)
- Acceso de propietario con solo lectura en inmobiliaria (V3)
- Comisiones de inmobiliaria (V3)
- White-label para inmobiliarias (V3)
- Tests automatizados (decisión del equipo)
- CI/CD con GitHub Actions (decisión del equipo)
- Internacionalización i18n

---

*Documento generado por Kairos · DLS Group SAS*
*Versión 1.0 — 2025 — Para uso interno de desarrollo*
