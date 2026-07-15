import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

// FR-034: reopen a RESOLVED case within 30 days.
export class ReopenCaseDto {
  @ApiProperty({ example: 'Citizen reports the landlord went back on the agreement.' })
  @IsString()
  @Length(1, 500)
  reason!: string;
}
