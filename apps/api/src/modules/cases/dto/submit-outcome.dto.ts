import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length } from 'class-validator';
import { CaseOutcome } from '@legalaid/shared';

// FR-027: volunteer submits a pending outcome. Case stays IN_PROGRESS until
// a supervisor confirms it via POST /cases/:id/outcome/confirm.
export class SubmitOutcomeDto {
  @ApiProperty({ enum: Object.values(CaseOutcome) })
  @IsIn(Object.values(CaseOutcome))
  outcome!: CaseOutcome;

  @ApiProperty({ example: 'Landlord agreed to withdraw the eviction notice after our letter.' })
  @IsString()
  @Length(1, 2000)
  notes!: string;
}
