import { IsInt, Min, Max, IsOptional, IsISO8601, IsString, Matches } from 'class-validator';

export class CreateAvailabilityDto {
  @IsInt()
  @Min(0)
  @Max(6)
  weekday!: number;

  @Matches(/^\d{2}:\d{2}:\d{2}$/)
  startTime!: string;

  @Matches(/^\d{2}:\d{2}:\d{2}$/)
  endTime!: string;

  @IsString()
  timezone!: string;

  @IsISO8601()
  @IsOptional()
  effectiveFrom?: string;

  @IsISO8601()
  @IsOptional()
  effectiveUntil?: string;
}
