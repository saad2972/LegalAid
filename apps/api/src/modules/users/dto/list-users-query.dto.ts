import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { UserRole } from '@legalaid/shared';

// Architecture §7.1 pagination convention: ?page=1&pageSize=20 -> {items, page, pageSize, total}
export class ListUsersQueryDto {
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

  // Admin-only filters (User Management page). Supervisor callers already get
  // an auto-scoped volunteer-only list server-side, so sending these as a
  // supervisor is meaningless — service layer only reads them when actor is admin.
  @ApiPropertyOptional({ enum: Object.values(UserRole) })
  @IsOptional()
  @IsIn(Object.values(UserRole))
  role?: UserRole;

  @ApiPropertyOptional({ example: 'Karachi' })
  @IsOptional()
  @IsString()
  city?: string;
}
