import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { CaseStatus, LegalDomain, Urgency } from '@legalaid/shared';

// Architecture §7.1 pagination convention + §7.3 filters (status/domain/city/page).
export class ListCasesQueryDto {
  @ApiPropertyOptional({ enum: Object.values(CaseStatus) })
  @IsOptional()
  @IsIn(Object.values(CaseStatus))
  status?: CaseStatus;

  @ApiPropertyOptional({ enum: Object.values(LegalDomain) })
  @IsOptional()
  @IsIn(Object.values(LegalDomain))
  domain?: LegalDomain;

  @ApiPropertyOptional({ enum: Object.values(Urgency) })
  @IsOptional()
  @IsIn(Object.values(Urgency))
  urgency?: Urgency;

  @ApiPropertyOptional({ example: 'Karachi' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'jane', description: 'Free-text search by case ID (prefix) or citizen name (Case Directory)' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['mine', 'queue', 'all'],
    description:
      'Volunteer only: "mine" = cases assigned to me, "queue" = open TRIAGED queue for my city, "all" (default) = union of both.',
  })
  @IsOptional()
  @IsIn(['mine', 'queue', 'all'])
  view?: 'mine' | 'queue' | 'all';

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number = 20;
}
