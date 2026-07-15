import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { DocumentsService } from './documents.service';
import { UploadDocumentDto } from './dto';

// Hard ceiling multer enforces before the file ever fully buffers in memory.
// Deliberately looser than MAX_FILE_SIZE_MB (10MB) — the DocumentsService
// check below is what returns the precise, correctly-coded 413; this is only
// a coarse safety net against someone streaming a huge body at the server.
const MULTER_HARD_CAP_BYTES = 50 * 1024 * 1024;

@ApiTags('documents')
@ApiBearerAuth()
@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('cases/:id/documents')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MULTER_HARD_CAP_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a document to a case (FR-050/051); anyone with case access' })
  async upload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') caseId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadDocumentDto,
  ) {
    return this.documentsService.upload(
      user,
      caseId,
      { buffer: file.buffer, size: file.size, originalName: file.originalname },
      dto,
    );
  }

  @Get('cases/:id/documents')
  @ApiOperation({ summary: 'List documents on a case, scope-filtered (FR-053)' })
  list(@CurrentUser() user: AuthenticatedUser, @Param('id') caseId: string) {
    return this.documentsService.listForCase(user, caseId);
  }

  @Get('documents/:id/download')
  @ApiOperation({ summary: 'Download a document, streamed from local disk (FR-052); logs access (FR-059)' })
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const { buffer, filename, mimeType } = await this.documentsService.download(user, id, req.ip);

    // The original filename is only ever used here, for the download's
    // Content-Disposition — never as a real disk path (that's always the
    // uuid-based storageKey, resolved server-side in DocumentStorageService).
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.send(buffer);
  }

  @Delete('documents/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete a document; citizen owner only, only before the case is assigned (FR-054)' })
  async delete(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    await this.documentsService.delete(user, id);
  }
}
