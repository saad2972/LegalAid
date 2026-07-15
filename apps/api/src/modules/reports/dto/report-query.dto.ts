import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class ReportQueryDto {
  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-07-01' })
  @IsOptional()
  @IsString()
  to?: string;

  @ApiPropertyOptional({
    enum: ['domain', 'volunteer', 'month'],
    description: 'getCaseVolume only — how to group the count.',
  })
  @IsOptional()
  @IsIn(['domain', 'volunteer', 'month'])
  groupBy?: 'domain' | 'volunteer' | 'month';

  @ApiPropertyOptional({
    example: 'Karachi',
    description: 'Admin only — filter every report to a single city instead of the whole system.',
  })
  @IsOptional()
  @IsString()
  city?: string;
}
