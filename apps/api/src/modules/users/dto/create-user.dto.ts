import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsEmail, IsIn, IsOptional, IsString, Length } from 'class-validator';
import { LegalDomain, UserRole } from '@legalaid/shared';
import { IsStrongPassword } from '../../auth/common/is-strong-password.decorator';

// Admin-direct-create only. PRD §3.5: supervisors and admins are created directly by
// an admin — no invite flow for these two roles. citizen/volunteer are rejected here;
// citizens self-register, volunteers come through POST /users/invites.
export class CreateUserDto {
  @ApiProperty({ example: 'priya@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'MyP4ssword' })
  @IsStrongPassword()
  password!: string;

  @ApiProperty({ example: 'Priya Supervisor' })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiPropertyOptional({ example: '+44 7700 900000' })
  @IsOptional()
  @IsString()
  @Length(1, 30)
  phone?: string;

  @ApiProperty({ enum: [UserRole.supervisor, UserRole.admin], example: UserRole.supervisor })
  @IsIn([UserRole.supervisor, UserRole.admin])
  role!: typeof UserRole.supervisor | typeof UserRole.admin;

  @ApiPropertyOptional({ type: [String], example: ['Karachi', 'Lahore'], description: 'Supervisor only' })
  @IsOptional()
  @IsArray()
  supervisedCities?: string[];

  @ApiPropertyOptional({ enum: Object.values(LegalDomain), isArray: true, description: 'Supervisor only' })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(Object.values(LegalDomain), { each: true })
  supervisedDomains?: LegalDomain[];
}
