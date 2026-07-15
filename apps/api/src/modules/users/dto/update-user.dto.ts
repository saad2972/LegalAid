import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { LegalDomain } from '@legalaid/shared';

// Admin general-edit endpoint (FR-110). Every field optional — admin sends only
// whatever role-specific fields apply to the target user.
export class UpdateUserDto {
  @ApiPropertyOptional({ enum: Object.values(LegalDomain), isArray: true, description: 'Volunteer only' })
  @IsOptional()
  @IsArray()
  @IsIn(Object.values(LegalDomain), { each: true })
  assignedDomains?: LegalDomain[];

  @ApiPropertyOptional({ example: 'Karachi', description: 'Volunteer only' })
  @IsOptional()
  @IsString()
  assignedCity?: string;

  @ApiPropertyOptional({ example: 5, description: 'Volunteer only' })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxActiveCases?: number;

  @ApiPropertyOptional({ type: [String], example: ['Karachi'], description: 'Supervisor only' })
  @IsOptional()
  @IsArray()
  supervisedCities?: string[];

  @ApiPropertyOptional({ enum: Object.values(LegalDomain), isArray: true, description: 'Supervisor only' })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(Object.values(LegalDomain), { each: true })
  supervisedDomains?: LegalDomain[];

  @ApiPropertyOptional({ example: false, description: 'Deactivate/reactivate the account' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
