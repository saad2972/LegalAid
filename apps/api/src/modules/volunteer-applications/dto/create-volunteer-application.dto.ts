import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length } from 'class-validator';
import { IsStrongPassword } from '../../auth/common/is-strong-password.decorator';

export class CreateVolunteerApplicationDto {
  @ApiProperty({ example: 'Marcus Aurelius' })
  @IsString()
  @Length(1, 200)
  fullName!: string;

  @ApiProperty({ example: 'marcus@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'BAR-12345' })
  @IsString()
  @Length(1, 100)
  barLicenseNumber!: string;

  @ApiProperty({ example: 'Karachi' })
  @IsString()
  @Length(1, 100)
  city!: string;

  @ApiProperty({ example: 'MyP4ssword' })
  @IsStrongPassword()
  password!: string;
}
