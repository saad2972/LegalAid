import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

// FR-084 reconnection catch-up: GET /cases/:id/messages/since?ts=<ISO timestamp>
export class MessagesSinceQueryDto {
  @ApiProperty({ example: '2026-07-13T10:00:00.000Z' })
  @IsISO8601()
  ts!: string;
}
