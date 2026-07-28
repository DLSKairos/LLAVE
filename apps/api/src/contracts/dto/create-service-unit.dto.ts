import { IsInt, IsString, Min, MinLength } from 'class-validator';

/**
 * Body de `POST /api/contracts/:id/service-units` (sección 5, Bloque 9).
 * `ServiceUnit` es el modelo que hace usable el modo `SHARED_PERSONS` de
 * `Property.serviceMode`: sin al menos una unidad configurada por contrato,
 * `ServiceBillsService.split` no puede repartir un recibo por personas.
 */
export class CreateServiceUnitDto {
  @IsString({ message: 'El nombre de la unidad es requerido' })
  @MinLength(1, { message: 'El nombre de la unidad es requerido' })
  unitName!: string;

  @IsInt({ message: 'El número de personas debe ser un número entero' })
  @Min(1, { message: 'El número de personas debe ser al menos 1' })
  persons!: number;
}
