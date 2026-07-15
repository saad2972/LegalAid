import { Injectable, ConflictException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLetterDto } from './dto/create-letter.dto';
import { UpdateLetterDto } from './dto/update-letter.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppEvents } from '../../events/app-events';
import { CasesService } from '../cases/cases.service';
import { AIService } from '../ai/ai.service';

// The DB stores letter content as a fixed-shape JSON blob (contentJson), but the
// frontend editor (LetterEditor) works in terms of an ordered array of named
// sections. These helpers translate between the two at the API boundary so the
// persisted shape can stay a simple object while the client gets a stable,
// editable list.
const LETTER_SECTIONS: Array<{ key: string; heading: string }> = [
  { key: 'salutation', heading: 'Salutation' },
  { key: 'issueSummary', heading: 'Issue Summary' },
  { key: 'legalContext', heading: 'Legal Context' },
  { key: 'recommendedActions', heading: 'Recommended Actions' },
  { key: 'closing', heading: 'Closing' },
];

function contentJsonToSections(contentJson: unknown): Array<{ key: string; heading: string; content: string }> {
  const data = (contentJson as Record<string, unknown>) ?? {};
  return LETTER_SECTIONS.map(({ key, heading }) => {
    const value = data[key];
    const content = Array.isArray(value) ? value.join('\n') : ((value as string | undefined) ?? '');
    return { key, heading, content };
  });
}

function toLetterResponse(letter: any) {
  const { contentJson, aiModelUsed, volunteer, ...rest } = letter;
  return {
    ...rest,
    sections: contentJsonToSections(contentJson),
    aiModel: aiModelUsed ?? undefined,
    approvedByName: volunteer?.name,
  };
}

const WITH_VOLUNTEER_NAME = { include: { volunteer: { select: { name: true } } } } as const;

@Injectable()
export class LettersService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
    private casesService: CasesService,
    private aiService: AIService,
  ) {}

  async createLetter(caseId: string, volunteerId: string, dto: CreateLetterDto) {
    // Verify case exists and volunteer is assigned to it
    const caseRecord = await this.prisma.case.findUnique({
      where: { id: caseId },
    });

    if (!caseRecord) {
      throw new NotFoundException();
    }

    if (caseRecord.assignedVolunteerId !== volunteerId) {
      throw new ForbiddenException();
    }

    // Start with empty or scaffold content
    const contentJson = {
      salutation: '',
      issueSummary: '',
      legalContext: '',
      recommendedActions: [],
      closing: '',
    };

    const letter = await this.prisma.advisoryLetter.create({
      data: {
        caseId,
        volunteerId,
        aiGenerated: dto.useAi,
        status: 'draft',
        contentJson,
        aiPromptVersion: null,
        aiModelUsed: null,
      },
      ...WITH_VOLUNTEER_NAME,
    });

    return toLetterResponse(letter);
  }

  async getLetterById(letterId: string) {
    return this.prisma.advisoryLetter.findUnique({
      where: { id: letterId },
    });
  }

  async getLettersForCase(caseId: string) {
    const letters = await this.prisma.advisoryLetter.findMany({
      where: { caseId },
      orderBy: { createdAt: 'desc' },
      ...WITH_VOLUNTEER_NAME,
    });

    return letters.map(toLetterResponse);
  }

  async updateLetter(letterId: string, volunteerId: string, dto: UpdateLetterDto) {
    const letter = await this.getLetterById(letterId);
    if (!letter) {
      throw new NotFoundException();
    }

    if (letter.volunteerId !== volunteerId) {
      throw new ForbiddenException();
    }

    // Cannot edit after approval
    if (letter.status !== 'draft') {
      throw new ConflictException({
        code: 'LETTER_IMMUTABLE',
        message: 'Cannot edit a letter after it has been approved.',
      });
    }

    const updateData: any = {};
    if (dto.contentJson) {
      updateData.contentJson = JSON.parse(dto.contentJson);
    }

    const updated = await this.prisma.advisoryLetter.update({
      where: { id: letterId },
      data: updateData,
      ...WITH_VOLUNTEER_NAME,
    });

    return toLetterResponse(updated);
  }

  async approveLetter(letterId: string, volunteerId: string) {
    const letter = await this.getLetterById(letterId);
    if (!letter) {
      throw new NotFoundException();
    }

    if (letter.volunteerId !== volunteerId) {
      throw new ForbiddenException();
    }

    if (letter.status !== 'draft') {
      throw new ConflictException({
        code: 'LETTER_IMMUTABLE',
        message: 'Only draft letters can be approved.',
      });
    }

    const now = new Date();
    const updated = await this.prisma.advisoryLetter.update({
      where: { id: letterId },
      data: {
        status: 'sent',
        approvedAt: now,
        sentAt: now,
      },
      ...WITH_VOLUNTEER_NAME,
    });

    // Announce internally so notifications can subscribe
    const kase = await this.prisma.case.findUniqueOrThrow({
      where: { id: letter.caseId },
      select: { ownerUserId: true },
    });
    this.eventEmitter.emit(AppEvents.LETTER_APPROVED_SENT, {
      caseId: letter.caseId,
      letterId,
      volunteerId,
      occurredAt: now,
      caseOwnerId: kase.ownerUserId,
    });

    // First letter sent for this case -> the case is now waiting on the
    // citizen. A no-op if the case isn't IN_PROGRESS (e.g. a follow-up letter
    // sent after the citizen already replied).
    const sentLetterCount = await this.prisma.advisoryLetter.count({
      where: { caseId: letter.caseId, status: 'sent' },
    });
    if (sentLetterCount === 1) {
      await this.casesService.autoTransitionOnLetterSent(letter.caseId);
    }

    return toLetterResponse(updated);
  }

  async draftWithAi(letterId: string, volunteerId: string, userId: string) {
    const letter = await this.getLetterById(letterId);
    if (!letter) {
      throw new NotFoundException();
    }

    if (letter.volunteerId !== volunteerId) {
      throw new ForbiddenException();
    }

    if (letter.status !== 'draft') {
      throw new ConflictException({
        code: 'LETTER_IMMUTABLE',
        message: 'Cannot AI-draft a letter after it has been approved.',
      });
    }

    const kase = await this.prisma.case.findUniqueOrThrow({
      where: { id: letter.caseId },
      select: { domain: true, description: true },
    });

    const result = await this.aiService.draftLetter('', kase.domain ?? 'other', kase.description, letter.caseId, userId);

    const contentJson = {
      salutation: result.salutation ?? '',
      issueSummary: result.issueSummary ?? '',
      legalContext: result.legalContext ?? '',
      recommendedActions: result.recommendedActions ?? [],
      closing: result.closing ?? '',
    };

    const updated = await this.prisma.advisoryLetter.update({
      where: { id: letterId },
      data: {
        contentJson,
        aiGenerated: !result.fallback,
        aiPromptVersion: 'v1',
      },
      ...WITH_VOLUNTEER_NAME,
    });

    return { ...toLetterResponse(updated), aiFallback: result.fallback };
  }

  async deleteLetter(letterId: string, volunteerId: string) {
    const letter = await this.getLetterById(letterId);
    if (!letter) {
      throw new NotFoundException();
    }

    if (letter.volunteerId !== volunteerId) {
      throw new ForbiddenException();
    }

    if (letter.status !== 'draft') {
      throw new ConflictException({
        code: 'LETTER_IMMUTABLE',
        message: 'Cannot delete a letter after it has been approved.',
      });
    }

    return this.prisma.advisoryLetter.delete({
      where: { id: letterId },
    });
  }
}
