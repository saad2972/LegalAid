import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { DocType } from '@legalaid/shared';

// The file itself arrives as multipart, handled separately by FileInterceptor
// (NestJS convention) — this DTO only covers the non-file form fields.
export class UploadDocumentDto {
  @ApiProperty({ enum: Object.values(DocType), example: DocType.court_letter })
  @IsEnum(DocType)
  docType!: DocType;
}
