import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

// Self-editable fields only. role/assignedDomains/assignedCity/maxActiveCases/
// supervisedCities/supervisedDomains/email are deliberately absent — changing
// those requires an admin (or, for capacity, a supervisor via PUT /users/:id/capacity).
export class UpdateMeDto {
  @ApiPropertyOptional({ example: 'Sarah Connor' })
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @ApiPropertyOptional({ example: '+44 7700 900000' })
  @IsOptional()
  @IsString()
  @Length(1, 30)
  phone?: string;
}
