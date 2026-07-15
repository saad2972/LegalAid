import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

// FR-024/029: supervisor/admin assigns or reassigns a case to a volunteer.
export class AssignCaseDto {
  @ApiProperty({ example: 'b3f1c2a0-...' })
  @IsUUID()
  volunteerId!: string;

  @ApiPropertyOptional({ example: 'Original volunteer went on leave', description: 'Required when reassigning' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  reason?: string;
}
