import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length } from 'class-validator';
import { IsStrongPassword } from '../common/is-strong-password.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'sarah@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'MyP4ssword', description: '>=8 chars, >=1 letter, >=1 digit, not a common password' })
  @IsStrongPassword()
  password!: string;

  @ApiProperty({ example: 'Sarah Connor' })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiPropertyOptional({ example: '+44 7700 900000' })
  @IsOptional()
  @IsString()
  @Length(1, 30)
  phone?: string;
}
