import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

// FR-020: citizen submits a new case. Domain/urgency are NOT accepted here —
// CasesService.create() runs AI triage automatically right after creation. If
// that classification is confident the case moves straight to TRIAGED;
// otherwise it stays NEW/needsHumanTriage=true for a supervisor/admin to
// classify manually via the generic transition endpoint.
export class CreateCaseDto {
  @ApiProperty({
    example:
      'My landlord served me an eviction notice yesterday and I do not understand what it means or how long I have to respond.',
    minLength: 50,
    description: 'Free-text description of the legal problem, at least 50 characters (FR-020).',
  })
  @IsString()
  @Length(50, 5000)
  description!: string;

  @ApiProperty({ example: 'Karachi' })
  @IsString()
  @Length(1, 100)
  city!: string;
}
