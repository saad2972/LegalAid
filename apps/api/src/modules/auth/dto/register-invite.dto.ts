import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';
import { IsStrongPassword } from '../common/is-strong-password.decorator';

export class RegisterInviteDto {
  @ApiProperty({ description: 'Raw invite token from the invite link' })
  @IsString()
  token!: string;

  @ApiProperty({ example: 'Marcus Aurelius' })
  @IsString()
  @Length(1, 200)
  name!: string;

  @ApiProperty({ example: 'MyP4ssword' })
  @IsStrongPassword()
  password!: string;

  @ApiPropertyOptional({ example: '+44 7700 900000' })
  @IsOptional()
  @IsString()
  @Length(1, 30)
  phone?: string;
}
