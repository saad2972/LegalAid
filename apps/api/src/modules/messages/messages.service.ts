import { ForbiddenException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Message } from '@legalaid/database';
import { ErrorCode, MessageDto, UserRole } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppEvents, MessageCreatedEvent } from '../../events/app-events';
import { CasesService } from '../cases/cases.service';
import type { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly casesService: CasesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(actor: AuthenticatedUser, caseId: string, dto: CreateMessageDto): Promise<MessageDto> {
    const kase = await this.casesService.getCaseInScopeOrThrow(actor, caseId);

    // FR-044: never trust the client on isInternal — a citizen can never post
    // an internal note, no matter what the request body says.
    const isInternal = actor.role !== UserRole.citizen && Boolean(dto.isInternal);
    if (dto.isInternal && actor.role === UserRole.citizen) {
      throw new ForbiddenException({
        code: ErrorCode.ROLE_INSUFFICIENT,
        message: 'Citizens cannot post internal notes.',
      });
    }

    const message = await this.prisma.message.create({
      data: {
        caseId: kase.id,
        authorUserId: actor.userId,
        body: dto.body,
        isInternal,
      },
      include: { author: { select: { name: true } } },
    });

    // PRD §4.2 / architecture §5.3: citizen replying resumes a paused case.
    // No-op if the case isn't AWAITING_CITIZEN or the actor isn't its citizen.
    await this.casesService.resumeFromAwaitingCitizenIfApplicable(actor, kase);

    this.eventEmitter.emit(AppEvents.MESSAGE_CREATED, {
      caseId: kase.id,
      messageId: message.id,
      authorUserId: actor.userId,
      isInternal,
      caseOwnerId: kase.ownerUserId,
      assignedVolunteerId: kase.assignedVolunteerId,
    } satisfies MessageCreatedEvent);

    return toMessageDto(message);
  }

  async list(actor: AuthenticatedUser, caseId: string): Promise<{ items: MessageDto[] }> {
    await this.casesService.getCaseInScopeOrThrow(actor, caseId);

    const messages = await this.prisma.message.findMany({
      where: this.visibilityFilter(actor, caseId),
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { name: true } } },
    });

    return { items: messages.map(toMessageDto) };
  }

  async listSince(actor: AuthenticatedUser, caseId: string, since: string): Promise<{ items: MessageDto[] }> {
    await this.casesService.getCaseInScopeOrThrow(actor, caseId);

    const messages = await this.prisma.message.findMany({
      where: { ...this.visibilityFilter(actor, caseId), createdAt: { gt: new Date(since) } },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: { name: true } } },
    });

    return { items: messages.map(toMessageDto) };
  }

  // FR-044: citizens never see isInternal=true messages; every staff role sees all.
  private visibilityFilter(actor: AuthenticatedUser, caseId: string) {
    if (actor.role === UserRole.citizen) {
      return { caseId, isInternal: false };
    }
    return { caseId };
  }
}

function toMessageDto(message: Message & { author?: { name: string } }): MessageDto {
  return {
    id: message.id,
    caseId: message.caseId,
    authorUserId: message.authorUserId,
    authorName: message.author?.name ?? 'Unknown',
    body: message.body,
    isInternal: message.isInternal,
    createdAt: message.createdAt.toISOString(),
  };
}
