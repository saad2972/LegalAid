import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PDFParse } from 'pdf-parse';
import * as tesseract from 'node-tesseract-ocr';
import sharp from 'sharp';
import { ExtractionStatus } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { DocumentStorageService } from '../storage/document-storage.service';
import { AppEvents, DocumentExtractedEvent } from '../../events/app-events';

/**
 * Pulls plain text out of an uploaded document so a later AI step (Chunk 10)
 * can summarise it. Runs fire-and-forget, kicked off right after the upload
 * response is sent (architecture §5.7) — never blocks the HTTP request.
 *
 * FR-056: failure is a normal, honest outcome, not a bug. If OCR/parsing
 * throws for any reason (bad PDF, missing Tesseract binary, unsupported HEIC
 * build), the document is still kept — it just resolves to
 * extractionStatus=failed instead of success, and a human reviews it manually.
 * A document row must always end up success or failed, never stuck pending.
 */
@Injectable()
export class ExtractionService {
  private readonly logger = new Logger(ExtractionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: DocumentStorageService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async extract(documentId: string): Promise<void> {
    const document = await this.prisma.document.findUnique({ where: { id: documentId } });
    if (!document) return;

    try {
      const text = await this.extractText(document.storageKey, document.mimeType);
      await this.prisma.document.update({
        where: { id: documentId },
        data: { extractedText: text, extractionStatus: ExtractionStatus.success },
      });
      this.emitExtracted(documentId, ExtractionStatus.success);
    } catch (error) {
      this.logger.warn(`Text extraction failed for document ${documentId}: ${(error as Error).message}`);
      await this.prisma.document.update({
        where: { id: documentId },
        data: { extractionStatus: ExtractionStatus.failed },
      });
      this.emitExtracted(documentId, ExtractionStatus.failed);
    }
  }

  private async extractText(storageKey: string, mimeType: string): Promise<string> {
    const buffer = await this.storage.get(storageKey);

    if (mimeType === 'application/pdf') {
      return this.extractFromPdf(buffer);
    }
    if (mimeType === 'image/heic') {
      // sharp converts HEIC -> PNG first, then the same OCR path handles it
      // (architecture §5.7). If this install of sharp/libvips has no HEIF
      // support, this throws and the caller marks the document failed —
      // exactly the documented FR-056 fallback, not a special case.
      const pngBuffer = await sharp(buffer).png().toBuffer();
      return this.extractFromImage(pngBuffer);
    }
    // jpeg / png
    return this.extractFromImage(buffer);
  }

  private async extractFromPdf(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  private async extractFromImage(buffer: Buffer): Promise<string> {
    // node-tesseract-ocr shells out to a system `tesseract` binary. If it
    // isn't installed, this rejects (e.g. "command not found") and bubbles up
    // to the caller's catch block, which is the correct FR-056 failure path.
    return tesseract.recognize(buffer, { lang: 'eng' });
  }

  private emitExtracted(documentId: string, status: typeof ExtractionStatus.success | typeof ExtractionStatus.failed): void {
    this.eventEmitter.emit(AppEvents.DOCUMENT_EXTRACTED, {
      documentId,
      status,
    } satisfies DocumentExtractedEvent);
  }
}
