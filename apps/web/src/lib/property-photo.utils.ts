/**
 * `Property.photos` siempre llega desde el API como URLs firmadas (regla
 * absoluta #9), pero `DELETE /api/properties/:id/photos/:photoPath` espera
 * el PATH crudo del storage (`properties/[propertyId]/[archivo]`), tal como
 * se guarda en la base de datos. Esta función recupera ese path a partir de
 * la URL firmada, sin importar si el backend corre en modo Supabase real o
 * en modo desarrollo (URLs locales firmadas con HMAC) — ambos preservan el
 * path del archivo intacto entre el origen y el query string.
 */
export function getPropertyPhotoStoragePath(signedUrl: string, propertyId: string): string {
  const marker = `properties/${propertyId}/`;

  try {
    const url = new URL(signedUrl);
    const decodedPath = decodeURIComponent(url.pathname);
    const markerIndex = decodedPath.indexOf(marker);
    return markerIndex === -1 ? decodedPath : decodedPath.slice(markerIndex);
  } catch {
    return signedUrl;
  }
}
