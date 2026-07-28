/**
 * Límites de subida de fotos de inmuebles, espejo de las validaciones del
 * backend (`PropertiesController`, sección "Backend `/api/properties`").
 * Centralizados aquí para no repetir los mismos números mágicos en el
 * dropzone del wizard y en el gestor de fotos de la edición.
 */
export const MAX_PHOTOS_PER_UPLOAD = 10;
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

export function isAllowedPhotoFile(file: File): boolean {
  return ALLOWED_PHOTO_MIME_TYPES.includes(file.type) && file.size <= MAX_PHOTO_SIZE_BYTES;
}
