import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

/**
 * POST /api/contracts/:id/renew — body opcional (Bloque 11). Reglas exactas
 * documentadas en `ContractsService.renew`/`resolveRenewalCanon`:
 *  - Sin body (o sin `canon` ni `applyIpc`): calcula el reajuste con
 *    `IpcService.getCurrentIpc()` — `newCanon = round(previousCanon *
 *    (1 + percentage / 100))` y crea un `IpcRecord`.
 *  - `canon` explícito: tiene prioridad sobre `applyIpc` (se ignora). Se usa
 *    tal cual como el canon del nuevo contrato; solo crea un `IpcRecord` si
 *    difiere del canon actual, con el porcentaje efectivo derivado
 *    (`(canon / previousCanon - 1) * 100`) — NO del IPC configurado.
 *  - `applyIpc: false` (y sin `canon`): usa el canon actual sin ningún
 *    ajuste, sin crear `IpcRecord`.
 */
export class RenewContractDto {
  @IsOptional()
  @IsInt({ message: 'El canon debe ser un número entero de pesos colombianos' })
  @Min(1, { message: 'El canon debe ser mayor a 0' })
  canon?: number;

  @IsOptional()
  @IsBoolean({ message: 'Indica si se debe aplicar el IPC automáticamente' })
  applyIpc?: boolean;
}
