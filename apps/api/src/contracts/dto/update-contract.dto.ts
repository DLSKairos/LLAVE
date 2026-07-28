import { IsBoolean, IsInt, IsISO8601, IsOptional, IsString, Min } from 'class-validator';

/**
 * PATCH /api/contracts/:id — solo aplicable con el contrato en DRAFT
 * (`ContractsService.update`). `contractText` es editable directamente: si
 * se envía, sobrescribe el texto tal cual (edición manual del arrendador);
 * si no se envía pero cambiaron otros datos, el servicio vuelve a generarlo
 * con `AiService.generateContract` para mantenerlo consistente.
 */
export class UpdateContractDto {
  @IsOptional()
  @IsInt({ message: 'El canon debe ser un número entero de pesos colombianos' })
  @Min(1, { message: 'El canon debe ser mayor a 0' })
  canon?: number;

  @IsOptional()
  @IsISO8601({}, { message: 'La fecha de inicio no es válida' })
  startDate?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'La fecha de finalización no es válida' })
  endDate?: string;

  @IsOptional()
  @IsInt({ message: 'El depósito debe ser un número entero de pesos colombianos' })
  @Min(0, { message: 'El depósito no puede ser negativo' })
  depositAmount?: number;

  @IsOptional()
  @IsBoolean({ message: 'Indica si el depósito es requerido' })
  depositRequired?: boolean;

  @IsOptional()
  @IsString({ message: 'Las condiciones especiales no son válidas' })
  specialConditions?: string;

  @IsOptional()
  @IsString({ message: 'El texto del contrato no es válido' })
  contractText?: string;
}
