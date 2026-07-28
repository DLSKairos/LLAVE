import { Type } from 'class-transformer';
import { ServiceType } from '@prisma/client';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import {
  SERVICE_BILL_STATUSES,
  ServiceBillStatus,
} from '../../common/constants/service-bill.constants';

const SERVICE_BILL_STATUS_VALUES = Object.values(SERVICE_BILL_STATUSES);

/** GET /api/service-bills/property/:propertyId — filtros por tipo de servicio y estado, paginado. */
export class ListServiceBillsQueryDto {
  @IsOptional()
  @IsEnum(ServiceType, { message: 'El tipo de servicio no es válido' })
  serviceType?: ServiceType;

  @IsOptional()
  @IsIn(SERVICE_BILL_STATUS_VALUES, { message: 'El estado del recibo no es válido' })
  status?: ServiceBillStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La página debe ser un número entero' })
  @Min(1, { message: 'La página debe ser mayor o igual a 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'El límite debe ser un número entero' })
  @Min(1, { message: 'El límite debe ser mayor o igual a 1' })
  @Max(100, { message: 'El límite no puede ser mayor a 100' })
  limit?: number;
}
