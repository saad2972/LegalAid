import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';

// FR-040/044: isInternal is accepted here but the service re-checks the actor's
// role server-side — a citizen sending isInternal=true must never be honoured.
export class CreateMessageDto {
  @ApiProperty({ example: 'Thanks for the update, I will gather the documents by Friday.' })
  @IsString()
  @Length(1, 5000)
  body!: string;

  @ApiPropertyOptional({ default: false, description: 'Staff-only internal note, never visible to the citizen.' })
  @IsOptional()
  @IsBoolean()
  isInternal?: boolean;
}
