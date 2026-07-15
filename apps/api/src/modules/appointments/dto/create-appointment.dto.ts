import { IsString, IsInt, IsPositive, IsISO8601, IsOptional } from 'class-validator';

export class CreateAppointmentDto {
  @IsString()
  volunteerId!: string;

  @IsISO8601()
  startsAt!: string;

  @IsInt()
  @IsPositive()
  durationMinutes!: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
