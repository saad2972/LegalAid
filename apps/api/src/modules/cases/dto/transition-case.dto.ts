import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { CaseStatus, LegalDomain, Urgency } from '@legalaid/shared';

// FR-026: the generic transition endpoint, for any move not covered by a
// more specific endpoint (claim/assign/release/outcome). Also doubles as the
// manual-triage path: a Supervisor/Admin moving NEW -> TRIAGED can supply
// domain/urgency by hand since there is no AI classifier yet (Chunk 10).
export class TransitionCaseDto {
  @IsIn(Object.values(CaseStatus))
  toState!: CaseStatus;

  @ApiPropertyOptional({ example: 'Duplicate of an existing case', description: 'Required for CLOSED/reopen/restore transitions' })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  reason?: string;

  @ApiPropertyOptional({ enum: Object.values(LegalDomain), description: 'Manual triage only: NEW -> TRIAGED' })
  @IsOptional()
  @IsIn(Object.values(LegalDomain))
  domain?: LegalDomain;

  @ApiPropertyOptional({ enum: Object.values(Urgency), description: 'Manual triage only: NEW -> TRIAGED' })
  @IsOptional()
  @IsIn(Object.values(Urgency))
  urgency?: Urgency;
}
