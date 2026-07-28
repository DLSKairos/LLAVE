/**
 * Reseñas de arrendatarios al terminar un contrato (sección 7/8.3, Bloque
 * 12). Refleja el modelo `TenantReview` de prisma/schema.prisma (sin
 * relaciones) y las formas de respuesta de `ReviewsService`
 * (`apps/api/src/reviews/reviews.service.ts`).
 */
export interface TenantReview {
  id: string;
  contractId: string;
  landlordId: string;
  tenantId: string;
  paymentScore: number;
  careScore: number;
  communicationScore: number;
  averageScore: number;
  comment: string | null;
  createdAt: string;
}

/** Ítem de `TenantReviewProfile.reviews` (`TenantReviewListItem` en el backend). */
export interface TenantReviewListItem {
  id: string;
  paymentScore: number;
  careScore: number;
  communicationScore: number;
  averageScore: number;
  comment: string | null;
  createdAt: string;
  landlordName: string;
  property: { id: string; name: string; city: string };
  period: { startDate: string; endDate: string };
}

/**
 * `GET /api/reviews/tenant/:tenantId` — perfil de calificaciones de un
 * arrendatario ("perfil verificado", sección 8.3). Los promedios llegan en
 * `null` cuando `reviews` está vacío (arrendatario sin calificaciones
 * todavía).
 */
export interface TenantReviewProfile {
  tenantId: string;
  totalReviews: number;
  averageScore: number | null;
  averagePaymentScore: number | null;
  averageCareScore: number | null;
  averageCommunicationScore: number | null;
  reviews: TenantReviewListItem[];
}

/** Body de `POST /api/reviews` (refleja `CreateReviewDto`). */
export interface CreateReviewPayload {
  contractId: string;
  paymentScore: number;
  careScore: number;
  communicationScore: number;
  comment?: string;
}
