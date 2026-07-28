import { IsBoolean } from 'class-validator';

export class UpdateAgentStatusDto {
  @IsBoolean({ message: 'El estado debe ser verdadero o falso' })
  isActive!: boolean;
}
