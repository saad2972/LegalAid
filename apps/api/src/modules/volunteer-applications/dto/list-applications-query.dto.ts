import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { ApplicationStatus } from '@legalaid/shared';

export class ListApplicationsQueryDto {
  @ApiPropertyOptional({ enum: Object.values(ApplicationStatus), example: 'pending' })
  @IsOptional()
  @IsIn(Object.values(ApplicationStatus))
  status?: ApplicationStatus;
}
