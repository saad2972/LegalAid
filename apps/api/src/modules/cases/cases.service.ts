import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Case, Prisma } from '@legalaid/database';
import {
  ActorType,
  CaseDto,
  CaseStateHistoryDto,
  CaseStatus,
  ErrorCode,
  LegalDomain,
  Urgency,
  UserRole,
} from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppEvents, CaseAssignedEvent, CaseStateChangedEvent, MessageCreatedEvent } from '../../events/app-events';
import { CaseStateMachine } from './case-state-machine';
import { AIService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { PaginatedResult } from '../users/users.service';
import type { CreateCaseDto } from './dto/create-case.dto';
import type { ListCasesQueryDto } from './dto/list-cases-query.dto';
import type { TransitionCaseDto } from './dto/transition-case.dto';
import type { AssignCaseDto } from './dto/assign-case.dto';
import type { SubmitOutcomeDto } from './dto/submit-outcome.dto';

// Reasons required per PRD §4.2's "Side Effects" column.
const REASON_REQUIRED_TRANSITIONS = new Set<string>([
  `${CaseStatus.NEW}->${CaseStatus.CLOSED}`,
  `${CaseStatus.TRIAGED}->${CaseStatus.CLOSED}`,
  `${CaseStatus.IN_PROGRESS}->${CaseStatus.CLOSED}`,
  `${CaseStatus.AWAITING_CITIZEN}->${CaseStatus.CLOSED}`,
  `${CaseStatus.RESOLVED}->${CaseStatus.IN_PROGRESS}`,
  `${CaseStatus.CLOSED}->${CaseStatus.NEW}`,
]);

const OPEN_CASE_STATUSES: CaseStatus[] = [
  CaseStatus.NEW,
  CaseStatus.TRIAGED,
  CaseStatus.ASSIGNED,
  CaseStatus.IN_PROGRESS,
  CaseStatus.AWAITING_CITIZEN,
];

const REOPEN_WINDOW_DAYS = 30;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// transitionRaw's `actor` param is never actually read when isSystem=true
// (canTransition checks rule.systemAllowed, not the role; the history row
// uses actorUserId=null/actorType=system) — this placeholder just satisfies
// the parameter's type for system-triggered transitions with no real actor
// in scope (e.g. LettersService.approveLetter has no AuthenticatedUser).
const SYSTEM_ACTOR: AuthenticatedUser = { userId: '', role: UserRole.admin, scope: { cities: [], domains: [] } };

interface TransitionOptions {
  reason?: string;
  // Extra Case columns to set atomically alongside the status change
  // (e.g. assignedVolunteerId on claim, outcomeConfirmedAt on confirm).
  // UncheckedUpdateInput (not UpdateInput) because updateMany only accepts
  // scalar FK fields (assignedVolunteerId: 'x'), not relation connect/disconnect.
  extraData?: Prisma.CaseUncheckedUpdateManyInput;
  domain?: LegalDomain;
  urgency?: Urgency;
}

@Injectable()
export class CasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
    private readonly aiService: AIService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(actor: AuthenticatedUser, dto: CreateCaseDto): Promise<CaseDto> {
    // Every new case starts NEW/needsHumanTriage=true. This is deliberately the
    // same row shape a classifier timeout/failure leaves behind, so the AI
    // triage step below is a pure best-effort upgrade on top, never a
    // precondition for the case existing.
    const created = await this.prisma.$transaction(async (tx) => {
      const newCase = await tx.case.create({
        data: {
          ownerUserId: actor.userId,
          city: dto.city,
          description: dto.description,
          title: dto.description.slice(0, 80),
          status: CaseStatus.NEW,
          needsHumanTriage: true,
        },
      });

      await tx.caseStateHistory.create({
        data: {
          caseId: newCase.id,
          fromState: null,
          toState: CaseStatus.NEW,
          actorUserId: actor.userId,
          actorType: ActorType.user,
        },
      });

      return newCase;
    });

    this.eventEmitter.emit(AppEvents.CASE_STATE_CHANGED, {
      caseId: created.id,
      from: null,
      to: CaseStatus.NEW,
      actorUserId: actor.userId,
      occurredAt: created.createdAt,
      caseOwnerId: created.ownerUserId,
      assignedVolunteerId: created.assignedVolunteerId,
    } satisfies CaseStateChangedEvent);

    const triaged = await this.autoTriage(actor, created);
    return toCaseDto(triaged);
  }

  /**
   * Best-effort AI triage immediately after intake (this is the "AI wakes up"
   * step from the product flow: citizen submits -> AI reads/categorises ->
   * case lands pre-sorted in a supervisor/volunteer queue instead of a raw
   * inbox). On a confident classification the case moves straight to TRIAGED
   * as a system actor; on low confidence, fallback, or any error it leaves the
   * case exactly as NEW/needsHumanTriage=true for a human to classify, which
   * is always a safe, already-supported state. Never throws — a failed AI call
   * must never block case creation.
   */
  private async autoTriage(actor: AuthenticatedUser, kase: Case): Promise<Case> {
    try {
      const result = await this.aiService.classifyQuery(kase.description, kase.id, actor.userId);

      const domain = result.domain as LegalDomain | undefined;
      const urgency = result.urgency as Urgency | undefined;
      const isConfident =
        !result.fallback &&
        (result.confidence ?? 0) >= 0.6 &&
        domain !== undefined &&
        Object.values(LegalDomain).includes(domain) &&
        urgency !== undefined &&
        Object.values(Urgency).includes(urgency);

      if (!isConfident) return kase;

      const needsSupervisorReview = urgency === Urgency.high;
      const aiTitle = result.title && result.title.length > 0 ? result.title : undefined;

      const updated = await this.transitionRaw(
        actor,
        kase,
        CaseStatus.TRIAGED,
        {
          extraData: {
            domain,
            urgency,
            needsHumanTriage: false,
            needsSupervisorReview,
            ...(aiTitle ? { title: aiTitle } : {}),
            classificationJson: {
              domain,
              urgency,
              rationale: result.rationale,
              confidence: result.confidence,
            },
          },
        },
        true,
      );

      if (needsSupervisorReview) {
        await this.alertSupervisors(updated);
      }

      await this.alertVolunteers(updated);

      return updated;
    } catch {
      // AI unavailable — the case simply stays NEW/needsHumanTriage=true, the
      // same as if this method were never called.
      return kase;
    }
  }

  /**
   * FR: a high-urgency case must reach a human supervisor immediately, not
   * just sit correctly-sorted in a queue. Notifies every supervisor whose
   * scope (city) actually covers this case — the same scope rule CasesService
   * already enforces for queue visibility.
   */
  private async alertSupervisors(kase: Case): Promise<void> {
    const supervisors = await this.prisma.user.findMany({
      where: {
        role: UserRole.supervisor,
        deletedAt: null,
        supervisedCities: { has: kase.city },
      },
      select: { id: true },
    });

    await Promise.all(
      supervisors.map((supervisor) =>
        this.prisma.notification.create({
          data: {
            userId: supervisor.id,
            type: 'high_urgency_case',
            payloadJson: { caseId: kase.id, city: kase.city, domain: kase.domain, urgency: kase.urgency },
          },
        }),
      ),
    );
  }

  /**
   * A TRIAGED, unclaimed case only reaches a volunteer if they happen to
   * check their queue — nothing previously told them a matching case had
   * just landed. Notifies every unclaimed volunteer whose scope (city +
   * domain) covers this case, mirroring the same scope rule used for queue
   * visibility (buildScopeFilter's 'queue' branch) and for alertSupervisors above.
   */
  private async alertVolunteers(kase: Case): Promise<void> {
    const volunteers = await this.prisma.user.findMany({
      where: {
        role: UserRole.volunteer,
        deletedAt: null,
        isActive: true,
        assignedCity: kase.city,
      },
      select: { id: true },
    });

    await Promise.all(
      volunteers.map((volunteer) =>
        this.notificationsService.createNotification(volunteer.id, 'volunteer_queue_case', {
          caseId: kase.id,
          city: kase.city,
          domain: kase.domain,
          urgency: kase.urgency,
        }),
      ),
    );
  }

  async list(actor: AuthenticatedUser, query: ListCasesQueryDto): Promise<PaginatedResult<CaseDto>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const where = this.buildScopeFilter(actor, query);

    const [items, total] = await Promise.all([
      this.prisma.case.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.case.count({ where }),
    ]);

    return { items: items.map(toCaseDto), page, pageSize, total };
  }

  async findOne(actor: AuthenticatedUser, caseId: string) {
    const kase = await this.loadInScopeOrThrow(actor, caseId);
    const [stateHistory, owner, assignedVolunteer, supervisingSupervisors] = await Promise.all([
      this.prisma.caseStateHistory.findMany({ where: { caseId }, orderBy: { occurredAt: 'asc' } }),
      this.prisma.user.findUnique({ where: { id: kase.ownerUserId }, select: { name: true } }),
      kase.assignedVolunteerId
        ? this.prisma.user.findUnique({ where: { id: kase.assignedVolunteerId }, select: { name: true } })
        : Promise.resolve(null),
      // Admin-only lookup — cases have no supervisorId FK; a supervisor's
      // reach over a case is purely computed from scope overlap (same rule
      // as isInScope's supervisor branch). Other roles don't need this, so
      // skip the query entirely rather than compute-and-discard.
      actor.role === UserRole.admin
        ? this.prisma.user.findMany({
            where: {
              role: UserRole.supervisor,
              deletedAt: null,
              supervisedCities: { has: kase.city },
            },
            select: { name: true },
          })
        : Promise.resolve(null),
    ]);

    const actorIds = [...new Set(stateHistory.map((row) => row.actorUserId).filter((id): id is string => Boolean(id)))];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
      : [];
    const actorNameById = new Map(actors.map((a) => [a.id, a.name]));

    return {
      ...toCaseDto(kase),
      citizenName: owner?.name ?? 'Unknown',
      assignedVolunteerName: assignedVolunteer?.name,
      ...(supervisingSupervisors
        ? { supervisorNames: supervisingSupervisors.map((s) => s.name) }
        : {}),
      stateHistory: stateHistory.map((row) => ({
        id: row.id,
        status: row.toState,
        actorName: row.actorUserId ? actorNameById.get(row.actorUserId) ?? 'Unknown' : 'System',
        timestamp: row.occurredAt.toISOString(),
        reason: row.reason ?? undefined,
      })),
      // messages/documents/appointments/letters embeds arrive once those
      // modules exist (Chunks 6/7/8/9) — omitted rather than faked with
      // empty arrays that would misleadingly imply "checked, none exist yet".
    };
  }

  async claim(actor: AuthenticatedUser, caseId: string): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    if (!actor.scope.cities.includes(kase.city)) {
      // Never in this volunteer's queue at all (wrong city) — a normal invalid
      // transition, not a capacity/scope leak.
      throw new ConflictException({
        code: ErrorCode.INVALID_STATE_TRANSITION,
        message: 'This case is not in your claimable queue.',
      });
    }

    if (kase.status !== CaseStatus.TRIAGED) {
      // Was claimable a moment ago but someone else got there first — the
      // race condition the UI needs to distinguish from a plain scope miss.
      throw new ConflictException({
        code: ErrorCode.CASE_ALREADY_CLAIMED,
        message: 'This case has already been claimed by another advocate.',
      });
    }

    await this.assertVolunteerUnderCapacity(actor.userId);

    const updated = await this.transition(actor, kase, CaseStatus.IN_PROGRESS, {
      extraData: { assignedVolunteerId: actor.userId },
    });

    const volunteer = await this.prisma.user.findUniqueOrThrow({
      where: { id: actor.userId },
      select: { name: true },
    });

    await this.postCaseClaimedMessage(kase.id, kase.ownerUserId, actor.userId, volunteer.name);

    this.eventEmitter.emit(AppEvents.CASE_ASSIGNED, {
      caseId: kase.id,
      volunteerId: actor.userId,
      previousVolunteerId: kase.assignedVolunteerId,
      caseOwnerId: kase.ownerUserId,
      caseTitle: kase.title,
      volunteerName: volunteer.name,
    } satisfies CaseAssignedEvent);

    return updated;
  }

  /**
   * Posts a system-flavoured chat message the instant a case is claimed, so
   * both parties see "Case claimed by X" in the Messages tab immediately —
   * there's no nullable/system author concept on Message today, so this is
   * authored by the claiming volunteer with a canned body rather than a
   * schema migration.
   */
  private async postCaseClaimedMessage(
    caseId: string,
    caseOwnerId: string,
    volunteerId: string,
    volunteerName: string,
  ): Promise<void> {
    const message = await this.prisma.message.create({
      data: {
        caseId,
        authorUserId: volunteerId,
        body: `Case claimed by ${volunteerName}.`,
        isInternal: false,
      },
    });

    this.eventEmitter.emit(AppEvents.MESSAGE_CREATED, {
      caseId,
      messageId: message.id,
      authorUserId: volunteerId,
      isInternal: false,
      caseOwnerId,
      assignedVolunteerId: volunteerId,
    } satisfies MessageCreatedEvent);
  }

  async assign(actor: AuthenticatedUser, caseId: string, dto: AssignCaseDto): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);
    const isReassignment = kase.assignedVolunteerId !== null;

    if (isReassignment && !dto.reason) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'A reason is required when reassigning an already-assigned case.',
      });
    }

    const volunteer = await this.prisma.user.findFirst({
      where: { id: dto.volunteerId, role: UserRole.volunteer, deletedAt: null },
    });
    if (!volunteer) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Volunteer not found.' });
    }

    await this.assertVolunteerUnderCapacity(volunteer.id);

    const previousVolunteerId = kase.assignedVolunteerId;
    const isFreshClaimFromQueue = kase.status === CaseStatus.TRIAGED;

    // Reassigning a case that's already ASSIGNED/IN_PROGRESS/etc. doesn't change
    // status — only TRIAGED -> ASSIGNED is a real state transition (§4.2). A
    // same-status "reassignment" still needs a history row, so it's special-cased
    // here instead of going through the state machine (which would reject a
    // same-status "transition" since it's not a listed row).
    let updated: Case;
    if (!isFreshClaimFromQueue) {
      updated = await this.updateWithVersionCheck(kase, {
        assignedVolunteerId: volunteer.id,
      });
      await this.prisma.caseStateHistory.create({
        data: {
          caseId: kase.id,
          fromState: kase.status,
          toState: kase.status,
          actorUserId: actor.userId,
          actorType: ActorType.user,
          reason: dto.reason ?? 'Reassigned',
        },
      });
    } else {
      updated = await this.transitionRaw(actor, kase, CaseStatus.IN_PROGRESS, {
        reason: dto.reason,
        extraData: { assignedVolunteerId: volunteer.id },
      });
      await this.postCaseClaimedMessage(kase.id, kase.ownerUserId, volunteer.id, volunteer.name);
    }

    this.eventEmitter.emit(AppEvents.CASE_ASSIGNED, {
      caseId: kase.id,
      volunteerId: volunteer.id,
      previousVolunteerId,
      caseOwnerId: kase.ownerUserId,
      caseTitle: kase.title,
      volunteerName: volunteer.name,
    } satisfies CaseAssignedEvent);

    return toCaseDto(updated);
  }

  async release(actor: AuthenticatedUser, caseId: string): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    if (actor.role === UserRole.volunteer && kase.assignedVolunteerId !== actor.userId) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Case not found.' });
    }

    return this.transition(actor, kase, CaseStatus.TRIAGED, {
      extraData: { assignedVolunteerId: null },
    });
  }

  async transitionGeneric(actor: AuthenticatedUser, caseId: string, dto: TransitionCaseDto): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    const extraData: Prisma.CaseUpdateInput = {};
    if (kase.status === CaseStatus.NEW && dto.toState === CaseStatus.TRIAGED) {
      if (dto.domain) extraData.domain = dto.domain;
      if (dto.urgency) extraData.urgency = dto.urgency;
      extraData.needsHumanTriage = false;
    }

    return this.transition(actor, kase, dto.toState, { reason: dto.reason, extraData });
  }

  async submitOutcome(actor: AuthenticatedUser, caseId: string, dto: SubmitOutcomeDto): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    if (kase.assignedVolunteerId !== actor.userId) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Case not found.' });
    }
    if (kase.status !== CaseStatus.IN_PROGRESS) {
      throw new ConflictException({
        code: ErrorCode.INVALID_STATE_TRANSITION,
        message: 'An outcome can only be submitted while the case is IN_PROGRESS.',
      });
    }

    // The volunteer's outcome submission resolves the case directly — there
    // is no separate supervisor confirmation step.
    const now = new Date();
    return this.transition(actor, kase, CaseStatus.RESOLVED, {
      extraData: {
        outcome: dto.outcome,
        outcomeNotes: dto.notes,
        outcomeConfirmedAt: now,
        resolvedAt: now,
      },
    });
  }

  async reopen(actor: AuthenticatedUser, caseId: string, reason: string): Promise<CaseDto> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    if (kase.status !== CaseStatus.RESOLVED || !kase.resolvedAt) {
      throw new ConflictException({
        code: ErrorCode.INVALID_STATE_TRANSITION,
        message: 'Only a RESOLVED case can be reopened.',
      });
    }

    const daysSinceResolved = (Date.now() - kase.resolvedAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceResolved > REOPEN_WINDOW_DAYS) {
      throw new ConflictException({
        code: ErrorCode.INVALID_STATE_TRANSITION,
        message: `This case was resolved more than ${REOPEN_WINDOW_DAYS} days ago and can no longer be reopened.`,
      });
    }

    return this.transition(actor, kase, CaseStatus.IN_PROGRESS, {
      reason,
      extraData: { outcome: null, outcomeNotes: null, outcomeConfirmedAt: null, resolvedAt: null },
    });
  }

  async getAudit(actor: AuthenticatedUser, caseId: string): Promise<CaseStateHistoryDto[]> {
    await this.loadInScopeOrThrow(actor, caseId);
    // No dedicated AuditLog wiring yet (Chunk 13) — CaseStateHistory is the
    // real, existing audit trail for a case today.
    const rows = await this.prisma.caseStateHistory.findMany({
      where: { caseId },
      orderBy: { occurredAt: 'asc' },
    });
    return rows.map(toCaseStateHistoryDto);
  }

  // AI Outcome Predictor (volunteer + supervisor only, per spec): a
  // deterministic, explainable heuristic — NOT a model call — based on this
  // case's own domain's historical favourable-outcome rate, scoped to the
  // case's city first and widened to domain-only if there isn't enough local
  // history to be meaningful. No sample ever produces a silent guess; the
  // rationale always states which pool (city+domain or domain-only) and size
  // backed the number.
  private static readonly MIN_SAMPLE_SIZE = 5;

  async getOutcomePrediction(
    actor: AuthenticatedUser,
    caseId: string,
  ): Promise<{ likelihood: 'low' | 'medium' | 'high'; rationale: string }> {
    const kase = await this.loadInScopeOrThrow(actor, caseId);

    if (!kase.domain) {
      return {
        likelihood: 'medium',
        rationale: 'This case has not yet been classified into a legal domain, so no historical comparison is available.',
      };
    }

    const cityScoped = await this.prisma.case.findMany({
      where: {
        domain: kase.domain,
        city: kase.city,
        status: { in: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
        outcome: { not: null },
      },
      select: { outcome: true },
    });

    let pool = cityScoped;
    let scopeLabel = `${kase.domain} cases in ${kase.city}`;

    if (pool.length < CasesService.MIN_SAMPLE_SIZE) {
      pool = await this.prisma.case.findMany({
        where: {
          domain: kase.domain,
          status: { in: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
          outcome: { not: null },
        },
        select: { outcome: true },
      });
      scopeLabel = `${kase.domain} cases across all cities`;
    }

    if (pool.length === 0) {
      return {
        likelihood: 'medium',
        rationale: `No resolved ${kase.domain} cases yet to compare against — this estimate will improve as more cases are resolved.`,
      };
    }

    const favourableCount = pool.filter((c) => c.outcome === 'favourable').length;
    const rate = favourableCount / pool.length;
    const likelihood: 'low' | 'medium' | 'high' = rate >= 0.6 ? 'high' : rate >= 0.35 ? 'medium' : 'low';
    const percent = Math.round(rate * 100);

    return {
      likelihood,
      rationale: `${percent}% of ${pool.length} resolved ${scopeLabel} ended favourably.`,
    };
  }

  // Supervisor dashboard's "Urgent Alerts": high-urgency cases still sitting
  // unclaimed 2+ hours after triage, plus in-progress cases whose latest
  // document was AI-flagged as requiring urgent action. Deliberately a
  // dedicated lightweight query rather than reusing list() + client-side
  // filtering, since the dashboard shouldn't have to pull every in-scope case
  // just to find the handful that are actually urgent.
  async getUrgentAlerts(actor: AuthenticatedUser): Promise<CaseDto[]> {
    const cityFilter = actor.role === UserRole.admin ? {} : { city: { in: actor.scope.cities } };
    // Admin's "System Bottlenecks" view widens the unclaimed window to 4h
    // (platform-wide alerts are naturally noisier than one supervisor's city),
    // while supervisor keeps the original 2h threshold unchanged.
    const unclaimedHoursThreshold = actor.role === UserRole.admin ? 4 : 2;
    const unclaimedSince = new Date(Date.now() - unclaimedHoursThreshold * 60 * 60 * 1000);

    const [unclaimedHighUrgency, urgentDocumentFlags] = await Promise.all([
      this.prisma.case.findMany({
        where: {
          ...cityFilter,
          status: CaseStatus.TRIAGED,
          urgency: Urgency.high,
          updatedAt: { lte: unclaimedSince },
        },
      }),
      this.prisma.document.findMany({
        where: {
          deletedAt: null,
          case: {
            ...cityFilter,
            status: { in: [CaseStatus.IN_PROGRESS, CaseStatus.AWAITING_CITIZEN] },
          },
        },
        select: { aiSummaryJson: true, case: true },
      }),
    ]);

    const flaggedCases = urgentDocumentFlags
      .filter((d) => (d.aiSummaryJson as { urgentActionRequired?: boolean } | null)?.urgentActionRequired === true)
      .map((d) => d.case);

    const byId = new Map<string, Case>();
    [...unclaimedHighUrgency, ...flaggedCases].forEach((c) => byId.set(c.id, c));

    return Array.from(byId.values())
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map(toCaseDto);
  }

  // Admin-only "System Bottlenecks" half of the dashboard: cities where
  // total assigned cases / total capacity across that city's volunteers
  // exceeds 90%. New, additive aggregation — doesn't touch getUtilisation's
  // existing per-volunteer shape used by Reports (supervisor/admin unaffected).
  async getCityCapacityBottlenecks(): Promise<Array<{ city: string; assignedCases: number; capacity: number; utilisation: number }>> {
    const volunteers = await this.prisma.user.findMany({
      where: { role: UserRole.volunteer, deletedAt: null, assignedCity: { not: null } },
      select: {
        assignedCity: true,
        maxActiveCases: true,
        assignedCases: { where: { status: { in: OPEN_CASE_STATUSES } } },
      },
    });

    const byCity = new Map<string, { assignedCases: number; capacity: number }>();
    volunteers.forEach((v) => {
      const city = v.assignedCity as string;
      const entry = byCity.get(city) ?? { assignedCases: 0, capacity: 0 };
      entry.assignedCases += v.assignedCases.length;
      entry.capacity += v.maxActiveCases || 5;
      byCity.set(city, entry);
    });

    return Array.from(byCity.entries())
      .map(([city, { assignedCases, capacity }]) => ({
        city,
        assignedCases,
        capacity,
        utilisation: capacity > 0 ? Math.round((assignedCases / capacity) * 100) : 0,
      }))
      .filter((row) => row.utilisation > 90)
      .sort((a, b) => b.utilisation - a.utilisation);
  }

  // Admin Dashboard's 4 info cards — plain counts, no role-scoping needed
  // (admin-only route) and no shared logic with other roles' dashboards to
  // risk breaking. Uses count() everywhere instead of pulling full lists.
  async getAdminDashboardSummary(): Promise<{
    totalActiveCases: number;
    unassignedCases: number;
    activeVolunteers: number;
    totalUsers: number;
  }> {
    const [totalActiveCases, unassignedCases, activeVolunteers, totalUsers] = await Promise.all([
      this.prisma.case.count({ where: { status: { in: OPEN_CASE_STATUSES } } }),
      this.prisma.case.count({ where: { status: CaseStatus.TRIAGED, assignedVolunteerId: null } }),
      this.prisma.user.count({ where: { role: UserRole.volunteer, deletedAt: null, isActive: true } }),
      this.prisma.user.count({ where: { deletedAt: null } }),
    ]);

    return { totalActiveCases, unassignedCases, activeVolunteers, totalUsers };
  }

  // ── The one choke point (architecture §5.3) ──────────────────────────────

  /**
   * The ONLY method that writes Case.status. Every endpoint above funnels
   * through here (directly or via transitionRaw). isSystem defaults to false
   * because every caller so far is a human actor; the AWAITING_CITIZEN ->
   * IN_PROGRESS auto-resume (fired by MessagesService/DocumentsService, not
   * built in this chunk) will call transitionRaw with isSystem=true.
   */
  private async transition(
    actor: AuthenticatedUser,
    kase: Case,
    toState: CaseStatus,
    options: TransitionOptions = {},
  ): Promise<CaseDto> {
    const updated = await this.transitionRaw(actor, kase, toState, options);
    return toCaseDto(updated);
  }

  private async transitionRaw(
    actor: AuthenticatedUser,
    kase: Case,
    toState: CaseStatus,
    options: TransitionOptions = {},
    isSystem = false,
  ): Promise<Case> {
    const role = actor.role;

    if (!CaseStateMachine.canTransition(kase.status, toState, role, isSystem)) {
      throw new ConflictException({
        code: ErrorCode.INVALID_STATE_TRANSITION,
        message: `Cannot move a case from ${kase.status} to ${toState}.`,
      });
    }

    const transitionKey = `${kase.status}->${toState}`;
    if (REASON_REQUIRED_TRANSITIONS.has(transitionKey) && !options.reason) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'A reason is required for this transition.',
      });
    }

    const sideEffects = this.terminalSideEffects(toState);

    const [updateResult, historyRow] = await this.prisma.$transaction([
      this.prisma.case.updateMany({
        where: { id: kase.id, version: kase.version },
        data: {
          status: toState,
          version: { increment: 1 },
          ...sideEffects,
          ...(options.extraData ?? {}),
        },
      }),
      this.prisma.caseStateHistory.create({
        data: {
          caseId: kase.id,
          fromState: kase.status,
          toState,
          actorUserId: isSystem ? null : actor.userId,
          actorType: isSystem ? ActorType.system : ActorType.user,
          reason: options.reason,
        },
      }),
    ]);

    if (updateResult.count === 0) {
      throw new ConflictException({
        code: ErrorCode.VERSION_CONFLICT,
        message: 'This case was changed by someone else. Please refresh and try again.',
      });
    }

    const updated = await this.prisma.case.findUniqueOrThrow({ where: { id: kase.id } });

    this.eventEmitter.emit(AppEvents.CASE_STATE_CHANGED, {
      caseId: kase.id,
      from: kase.status,
      to: toState,
      actorUserId: isSystem ? undefined : actor.userId,
      occurredAt: historyRow.occurredAt,
      caseOwnerId: updated.ownerUserId,
      assignedVolunteerId: updated.assignedVolunteerId,
    } satisfies CaseStateChangedEvent);

    return updated;
  }

  private async updateWithVersionCheck(kase: Case, data: Prisma.CaseUncheckedUpdateManyInput): Promise<Case> {
    const result = await this.prisma.case.updateMany({
      where: { id: kase.id, version: kase.version },
      data: { ...data, version: { increment: 1 } },
    });
    if (result.count === 0) {
      throw new ConflictException({
        code: ErrorCode.VERSION_CONFLICT,
        message: 'This case was changed by someone else. Please refresh and try again.',
      });
    }
    return this.prisma.case.findUniqueOrThrow({ where: { id: kase.id } });
  }

  private terminalSideEffects(toState: CaseStatus): Prisma.CaseUncheckedUpdateManyInput {
    if (toState === CaseStatus.CLOSED) return { closedAt: new Date() };
    return {};
  }

  /**
   * Public entry point for other modules (Messages, the WS gateway) that need
   * the exact same 404-not-403 scope rule this service already enforces, so
   * "can this user see this case" is never re-implemented a second time.
   */
  async getCaseInScopeOrThrow(actor: AuthenticatedUser, caseId: string): Promise<Case> {
    return this.loadInScopeOrThrow(actor, caseId);
  }

  /**
   * PRD §4.2 / architecture §5.3: AWAITING_CITIZEN -> IN_PROGRESS fires
   * automatically when the case's own citizen posts a message (or, later,
   * uploads a document) — never triggered directly by a human role. A no-op
   * if the case isn't currently AWAITING_CITIZEN, so callers (MessagesService)
   * can call this unconditionally after every citizen message without checking
   * the case status themselves first.
   */
  async resumeFromAwaitingCitizenIfApplicable(actor: AuthenticatedUser, kase: Case): Promise<void> {
    if (kase.status !== CaseStatus.AWAITING_CITIZEN) return;
    if (actor.role !== UserRole.citizen || kase.ownerUserId !== actor.userId) return;

    await this.transitionRaw(actor, kase, CaseStatus.IN_PROGRESS, {}, true);
  }

  /**
   * Fired by LettersService the first time a letter is sent to the citizen —
   * moves the case to AWAITING_CITIZEN so it's clear the ball is now in the
   * citizen's court. A no-op if the case isn't currently IN_PROGRESS (e.g. a
   * follow-up letter sent after the citizen already replied, or a letter sent
   * on an already-resolved case), matching the same "safe no-op" convention
   * as resumeFromAwaitingCitizenIfApplicable above.
   */
  async autoTransitionOnLetterSent(caseId: string): Promise<void> {
    const kase = await this.prisma.case.findUnique({ where: { id: caseId } });
    if (!kase || kase.status !== CaseStatus.IN_PROGRESS) return;

    await this.transitionRaw(SYSTEM_ACTOR, kase, CaseStatus.AWAITING_CITIZEN, {}, true);
  }

  // ── Scope resolution (PRD §3.3) ──────────────────────────────────────────

  private async loadInScopeOrThrow(actor: AuthenticatedUser, caseId: string): Promise<Case> {
    const kase = await this.prisma.case.findUnique({ where: { id: caseId } });
    if (!kase || !this.isInScope(actor, kase)) {
      // FR-009: scope miss looks exactly like "doesn't exist".
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Case not found.' });
    }
    return kase;
  }

  private isInScope(actor: AuthenticatedUser, kase: Case): boolean {
    switch (actor.role) {
      case UserRole.admin:
        return true;
      case UserRole.citizen:
        return kase.ownerUserId === actor.userId;
      case UserRole.volunteer:
        return (
          kase.assignedVolunteerId === actor.userId ||
          (kase.status === CaseStatus.TRIAGED && actor.scope.cities.includes(kase.city))
        );
      case UserRole.supervisor:
        return actor.scope.cities.includes(kase.city);
      default:
        return false;
    }
  }

  private buildScopeFilter(actor: AuthenticatedUser, query: ListCasesQueryDto): Prisma.CaseWhereInput {
    const filters: Prisma.CaseWhereInput = {};
    if (query.status) filters.status = query.status;
    if (query.domain) filters.domain = query.domain;
    if (query.urgency) filters.urgency = query.urgency;
    if (query.city) filters.city = query.city;
    if (query.search) {
      // AND (not OR on `filters` directly) — the volunteer branch below
      // already returns its own top-level `OR: [mine, queue]`, which would
      // silently clobber a same-named `filters.OR` key on spread. Wrapping
      // search in AND keeps it composable with every role's own filter shape.
      // Case ID is a Postgres uuid column — no LIKE/startsWith support at the
      // DB level, so only a syntactically-valid full UUID is ever compared
      // against it (equals), or Postgres throws "invalid input syntax for
      // type uuid" instead of just returning zero rows. Citizen name search
      // joins through the real `owner` relation rather than a raw query.
      const searchClauses: Prisma.CaseWhereInput[] = [
        { owner: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
      if (UUID_PATTERN.test(query.search)) {
        searchClauses.push({ id: { equals: query.search } });
      }
      filters.AND = [{ OR: searchClauses }];
    }

    switch (actor.role) {
      case UserRole.citizen:
        return { ...filters, ownerUserId: actor.userId };

      case UserRole.volunteer: {
        const mine: Prisma.CaseWhereInput = { assignedVolunteerId: actor.userId };
        const queue: Prisma.CaseWhereInput = {
          status: CaseStatus.TRIAGED,
          city: { in: actor.scope.cities },
        };

        if (query.view === 'mine') return { ...filters, ...mine };
        if (query.view === 'queue') return { ...filters, ...queue };
        return { ...filters, OR: [mine, queue] };
      }

      case UserRole.supervisor:
        return {
          ...filters,
          city: { in: actor.scope.cities },
        };

      case UserRole.admin:
      default:
        return filters;
    }
  }

  private async assertVolunteerUnderCapacity(volunteerId: string): Promise<void> {
    const volunteer = await this.prisma.user.findUniqueOrThrow({ where: { id: volunteerId } });
    if (volunteer.maxActiveCases === null || volunteer.maxActiveCases === undefined) return;

    // Capacity is computed live from a count query rather than a stored counter
    // (no counter column exists on User, and at this scale a live count is
    // always correct with no drift risk — simpler than keeping a counter in sync).
    const activeCount = await this.prisma.case.count({
      where: { assignedVolunteerId: volunteerId, status: { in: OPEN_CASE_STATUSES } },
    });

    if (activeCount >= volunteer.maxActiveCases) {
      throw new ConflictException({
        code: ErrorCode.CAPACITY_EXCEEDED,
        message: 'This volunteer is already at their maximum active case capacity.',
      });
    }
  }
}

function toCaseDto(kase: Case): CaseDto {
  return {
    id: kase.id,
    ownerUserId: kase.ownerUserId,
    assignedVolunteerId: kase.assignedVolunteerId,
    domain: kase.domain as LegalDomain | null,
    urgency: kase.urgency as Urgency | null,
    city: kase.city,
    status: kase.status as CaseStatus,
    title: kase.title,
    description: kase.description,
    outcome: kase.outcome as CaseDto['outcome'],
    outcomeNotes: kase.outcomeNotes,
    outcomeConfirmedAt: kase.outcomeConfirmedAt ? kase.outcomeConfirmedAt.toISOString() : null,
    classification: (kase.classificationJson as CaseDto['classification']) ?? null,
    needsSupervisorReview: kase.needsSupervisorReview,
    needsHumanTriage: kase.needsHumanTriage,
    resolvedAt: kase.resolvedAt ? kase.resolvedAt.toISOString() : null,
    closedAt: kase.closedAt ? kase.closedAt.toISOString() : null,
    version: kase.version,
    createdAt: kase.createdAt.toISOString(),
    updatedAt: kase.updatedAt.toISOString(),
  };
}

function toCaseStateHistoryDto(row: {
  id: string;
  caseId: string;
  fromState: string | null;
  toState: string;
  actorUserId: string | null;
  actorType: string;
  reason: string | null;
  occurredAt: Date;
}): CaseStateHistoryDto {
  return {
    id: row.id,
    caseId: row.caseId,
    fromState: row.fromState as CaseStatus | null,
    toState: row.toState as CaseStatus,
    actorUserId: row.actorUserId,
    actorType: row.actorType as CaseStateHistoryDto['actorType'],
    reason: row.reason,
    occurredAt: row.occurredAt.toISOString(),
  };
}
