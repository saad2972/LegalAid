import { IsEnum, IsOptional, IsString } from 'class-validator';
import { AppointmentStatus } from '@legalaid/shared';

export class UpdateAppointmentDto {
  @IsEnum(['pending', 'confirmed', 'cancelled', 'completed'])
  @IsOptional()
  status?: AppointmentStatus;

  @IsString()
  @IsOptional()
  notes?: string;
}
