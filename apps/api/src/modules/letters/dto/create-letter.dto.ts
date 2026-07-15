import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateLetterDto {
  @IsBoolean()
  useAi!: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}
