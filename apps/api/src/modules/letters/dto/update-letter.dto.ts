import { IsString, IsOptional } from 'class-validator';

export class UpdateLetterDto {
  @IsOptional()
  @IsString()
  contentJson?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
