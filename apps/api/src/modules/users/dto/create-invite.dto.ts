import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString } from 'class-validator';

// FR-002 issuing side.
export class CreateInviteDto {
  @ApiProperty({ example: 'marcus@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Karachi' })
  @IsString()
  city!: string;
}
