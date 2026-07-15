import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

// FR-030
export class SetCapacityDto {
  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(0)
  maxActiveCases!: number;
}
