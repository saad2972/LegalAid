import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { Document } from '@legalaid/database';
import type { Env } from '../../config/env';
import { CaseStatus, DocType, DocumentAccessAction, DocumentDto, ErrorCode, ExtractionStatus, UserRole } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppEvents, DocumentExtractedEvent, DocumentUploadedEvent } from '../../events/app-events';
import { sniffFileType } from '../../common/utils/file-signature';
import { CasesService } from '../cases/cases.service';
import { DocumentStorageService } from '../storage/document-storage.service';
import { ExtractionService } from '../extraction/extraction.service';
import { AIService } from '../ai/ai.service';
import type { UploadDocumentDto } from './dto/upload-document.dto';

const EXTENSION_BY_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/heic': '.heic',
};

export interface UploadedFile {
  buffer: Buffer;
  size: number;
  originalName: string;
}

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
  private readonly maxFileSizeBytes: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly casesService: CasesService,
    private readonly storage: DocumentStorageService,
    private readonly extraction: ExtractionService,
    private readonly aiService: AIService,
    private readonly eventEmitter: EventEmitter2,
    config: ConfigService<Env, true>,
  ) {
    this.maxFileSizeBytes = config.get('MAX_FILE_SIZE_MB', { infer: true }) * 1024 * 1024;
  }

  // Chunk 10's missing link: ExtractionService emits DOCUMENT_EXTRACTED once
  // OCR/PDF text is available, but nothing consumed it — aiSummaryJson was
  // never populated. This is the summarisation step the PRD's Documents tab
  // (3-bullet summary + urgent-action banner) depends on.
  @OnEvent(AppEvents.DOCUMENT_EXTRACTED)
  async onDocumentExtracted(payload: DocumentExtractedEvent): Promise<void> {
    if (payload.status !== 'success') return;

    const document = await this.prisma.document.findUnique({ where: { id: payload.documentId } });
    if (!document || document.deletedAt || !document.extractedText) return;

    try {
      const summary = await this.aiService.summariseDocument(document.extractedText, document.caseId, document.uploaderUserId);
      await this.prisma.document.update({
        where: { id: document.id },
        data: {
          aiSummaryJson: {
            summaryBullets: summary.summaryBullets ?? [],
            deadlines: summary.deadlines ?? [],
            urgentActionRequired: summary.urgentActionRequired ?? false,
            confidence: summary.confidence ?? 0,
          },
        },
      });
    } catch (error) {
      // Same FR-056 posture as extraction itself: a failed AI summary is a
      // normal outcome (fallback/timeout/parse error), not a crash — the
      // document just keeps aiSummaryJson=null and a human reads it directly.
      this.logger.warn(`Document summarisation failed for document ${document.id}: ${(error as Error).message}`);
    }
  }

  async upload(
    actor: AuthenticatedUser,
    caseId: string,
    file: UploadedFile,
    dto: UploadDocumentDto,
  ): Promise<DocumentDto> {
    const kase = await this.casesService.getCaseInScopeOrThrow(actor, caseId);

    // NFR-S11 / FR-057: size and type are checked here, not left to multer
    // alone, so the error codes match the shared ErrorCode union exactly.
    if (file.size > this.maxFileSizeBytes) {
      throw new PayloadTooLargeException({
        code: ErrorCode.FILE_TOO_LARGE,
        message: `File exceeds the ${Math.round(this.maxFileSizeBytes / (1024 * 1024))}MB limit.`,
      });
    }

    // Sniff real bytes — never trust the client's Content-Type or filename.
    const sniffedType = sniffFileType(file.buffer);
    if (!sniffedType) {
      throw new UnsupportedMediaTypeException({
        code: ErrorCode.UNSUPPORTED_FILE_TYPE,
        message: 'This file type is not supported. Allowed: PDF, JPEG, PNG, HEIC.',
      });
    }

    const extension = EXTENSION_BY_MIME[sniffedType];
    const storageKey = this.storage.buildStorageKey(kase.id, extension);
    await this.storage.put(file.buffer, storageKey);

    const document = await this.prisma.document.create({
      data: {
        caseId: kase.id,
        uploaderUserId: actor.userId,
        filenameOriginal: file.originalName,
        storageKey,
        mimeType: sniffedType,
        sizeBytes: file.size,
        docType: dto.docType,
      },
    });

    this.eventEmitter.emit(AppEvents.DOCUMENT_UPLOADED, {
      caseId: kase.id,
      documentId: document.id,
      uploaderUserId: actor.userId,
      caseOwnerId: kase.ownerUserId,
      assignedVolunteerId: kase.assignedVolunteerId,
    } satisfies DocumentUploadedEvent);

    // FR-055/056: extraction runs in the background — never block the upload
    // response on OCR/PDF parsing, which can take several seconds. No queue
    // module exists yet, so this is a deliberate simple fire-and-forget call
    // (architecture's InProcessJobQueue equivalent, without building the
    // abstraction for a single background task).
    this.extraction.extract(document.id).catch((error) => {
      // extract() already catches its own failures and marks the row
      // `failed` — this second catch only guards against a truly unexpected
      // throw so a background rejection can never crash the process.
      // eslint-disable-next-line no-console
      console.error(`Unexpected extraction error for document ${document.id}:`, error);
    });

    // PRD §4.2: a citizen uploading a document (like a message) resumes a
    // paused AWAITING_CITIZEN case.
    await this.casesService.resumeFromAwaitingCitizenIfApplicable(actor, kase);

    return toDocumentDto(document);
  }

  async listForCase(actor: AuthenticatedUser, caseId: string): Promise<DocumentDto[]> {
    await this.casesService.getCaseInScopeOrThrow(actor, caseId);

    const documents = await this.prisma.document.findMany({
      where: { caseId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    return documents.map(toDocumentDto);
  }

  async download(
    actor: AuthenticatedUser,
    documentId: string,
    ip: string | undefined,
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string }> {
    const document = await this.loadInScopeOrThrow(actor, documentId);

    const buffer = await this.storage.get(document.storageKey);

    // FR-059: every download is logged, append-only — insert only, never
    // update or delete this row anywhere.
    await this.prisma.documentAccessLog.create({
      data: {
        documentId: document.id,
        userId: actor.userId,
        action: DocumentAccessAction.download,
        ip,
      },
    });

    return { buffer, filename: document.filenameOriginal, mimeType: document.mimeType };
  }

  async delete(actor: AuthenticatedUser, documentId: string): Promise<void> {
    const document = await this.loadInScopeOrThrow(actor, documentId);
    const kase = await this.casesService.getCaseInScopeOrThrow(actor, document.caseId);

    // FR-054: citizen owner only, and only pre-assignment.
    if (actor.role !== UserRole.citizen || kase.ownerUserId !== actor.userId) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Document not found.' });
    }
    if (kase.status !== CaseStatus.NEW && kase.status !== CaseStatus.TRIAGED) {
      throw new ForbiddenException({
        code: ErrorCode.ROLE_INSUFFICIENT,
        message: 'Documents can only be deleted before the case is assigned to a volunteer.',
      });
    }

    // Soft delete only — the PRD's "purge after 30 days" is a [v1.1] cleanup
    // job; the file itself is left on disk for that future job to remove.
    await this.prisma.document.update({
      where: { id: document.id },
      data: { deletedAt: new Date() },
    });
  }

  private async loadInScopeOrThrow(actor: AuthenticatedUser, documentId: string): Promise<Document> {
    const document = await this.prisma.document.findUnique({ where: { id: documentId } });
    if (!document || document.deletedAt) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Document not found.' });
    }

    // Reuses the case's own scope rule (Chunk 6's established pattern) rather
    // than re-implementing "can this user see this case" a third time.
    // Throws its own 404 if the case is out of scope — same effect either way.
    await this.casesService.getCaseInScopeOrThrow(actor, document.caseId);

    return document;
  }
}

function toDocumentDto(document: Document): DocumentDto {
  return {
    id: document.id,
    caseId: document.caseId,
    uploaderUserId: document.uploaderUserId,
    filenameOriginal: document.filenameOriginal,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    docType: document.docType as DocType,
    extractionStatus: document.extractionStatus as ExtractionStatus,
    aiSummary: (document.aiSummaryJson as DocumentDto['aiSummary']) ?? null,
    createdAt: document.createdAt.toISOString(),
  };
}
