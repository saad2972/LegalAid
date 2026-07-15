import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma } from '@legalaid/database';
import { CaseStatus, ErrorCode, UserRole } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

interface CaseVolumeRow {
  groupKey: string;
  count: number;
}

interface ResolutionTimeRow {
  caseId: string;
  volunteer: string;
  status: string;
  daysToResolve: number;
}

interface OutcomeRow {
  outcome: string;
  count: number;
}

interface UtilisationRow {
  volunteerId: string;
  volunteerName: string;
  assignedCases: number;
  capacity: number;
  utilisation: number;
}

export interface CaseStateHistoryReportRow {
  caseId: string;
  fromState: string;
  toState: string;
  actorName: string;
  reason: string;
  occurredAt: string;
}

export interface AIInteractionReportRow {
  id: string;
  caseId: string;
  feature: string;
  status: string;
  reasonCode: string;
  latencyMs: number;
  createdAt: string;
}

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  // Admin sees the whole system by default, or a single city via ?city= for
  // cross-city comparison. Supervisors are locked to their own scope.cities —
  // they cannot widen it with a city= param, only admins may pass one.
  private resolveCityFilter(actor: AuthenticatedUser, requestedCity?: string): string[] | undefined {
    if (actor.role === UserRole.supervisor) {
      if (requestedCity && !actor.scope.cities.includes(requestedCity)) {
        throw new ForbiddenException({
          code: ErrorCode.ROLE_INSUFFICIENT,
          message: 'You can only view reports for your own city.',
        });
      }
      return actor.scope.cities;
    }

    // admin
    return requestedCity ? [requestedCity] : undefined;
  }

  private dateRangeFilter(from?: Date, to?: Date): Prisma.DateTimeFilter | undefined {
    if (!from && !to) return undefined;
    const range: Prisma.DateTimeFilter = {};
    if (from) range.gte = from;
    if (to) range.lte = to;
    return range;
  }

  async getCaseVolume(
    actor: AuthenticatedUser,
    from?: Date,
    to?: Date,
    groupBy: 'domain' | 'volunteer' | 'month' = 'domain',
    city?: string,
  ): Promise<CaseVolumeRow[]> {
    const cities = this.resolveCityFilter(actor, city);

    const createdAt = this.dateRangeFilter(from, to);
    const cases = await this.prisma.case.findMany({
      where: {
        ...(createdAt ? { createdAt } : {}),
        ...(cities ? { city: { in: cities } } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        domain: true,
        assignedVolunteer: {
          select: { id: true, name: true },
        },
      },
    });

    const grouped = new Map<string, number>();

    cases.forEach((c) => {
      let key = '';
      if (groupBy === 'domain') {
        key = c.domain || 'unassigned';
      } else if (groupBy === 'volunteer') {
        key = c.assignedVolunteer?.name || 'unassigned';
      } else if (groupBy === 'month') {
        const month = c.createdAt.toISOString().split('T')[0].slice(0, 7);
        key = month;
      }
      grouped.set(key, (grouped.get(key) || 0) + 1);
    });

    return Array.from(grouped.entries()).map(([groupKey, count]) => ({
      groupKey,
      count,
    }));
  }

  async getResolutionTime(
    actor: AuthenticatedUser,
    from?: Date,
    to?: Date,
    city?: string,
  ): Promise<{
    median: number;
    p90: number;
    cases: ResolutionTimeRow[];
  }> {
    const cities = this.resolveCityFilter(actor, city);
    const createdAt = this.dateRangeFilter(from, to);

    const resolved = await this.prisma.case.findMany({
      where: {
        status: CaseStatus.RESOLVED,
        ...(createdAt ? { createdAt } : {}),
        ...(cities ? { city: { in: cities } } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        resolvedAt: true,
        status: true,
        assignedVolunteer: {
          select: { name: true },
        },
      },
    });

    const durations = resolved
      .map((c) => {
        const days = c.resolvedAt
          ? Math.ceil(
              (c.resolvedAt.getTime() - c.createdAt.getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : 0;
        return days;
      })
      .sort((a, b) => a - b);

    const getPercentile = (arr: number[], p: number) => {
      if (arr.length === 0) return 0;
      const idx = Math.ceil((p / 100) * arr.length) - 1;
      return arr[Math.max(0, idx)];
    };

    const median = getPercentile(durations, 50);
    const p90 = getPercentile(durations, 90);

    const cases: ResolutionTimeRow[] = resolved.map((c) => ({
      caseId: c.id,
      volunteer: c.assignedVolunteer?.name || 'unassigned',
      status: c.status,
      daysToResolve: Math.ceil(
        (c.resolvedAt
          ? c.resolvedAt.getTime() - c.createdAt.getTime()
          : 0) /
          (1000 * 60 * 60 * 24),
      ),
    }));

    return { median, p90, cases };
  }

  async getOutcomes(actor: AuthenticatedUser, from?: Date, to?: Date, city?: string): Promise<OutcomeRow[]> {
    const cities = this.resolveCityFilter(actor, city);
    const createdAt = this.dateRangeFilter(from, to);

    const outcomes = await this.prisma.case.findMany({
      where: {
        status: { in: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
        ...(createdAt ? { createdAt } : {}),
        ...(cities ? { city: { in: cities } } : {}),
      },
      select: { outcome: true },
    });

    const grouped = new Map<string, number>();
    outcomes.forEach((c) => {
      const outcome = c.outcome || 'no_outcome';
      grouped.set(outcome, (grouped.get(outcome) || 0) + 1);
    });

    return Array.from(grouped.entries()).map(([outcome, count]) => ({
      outcome,
      count,
    }));
  }

  async getUtilisation(actor: AuthenticatedUser, city?: string): Promise<UtilisationRow[]> {
    const cities = this.resolveCityFilter(actor, city);

    const volunteers = await this.prisma.user.findMany({
      where: {
        role: 'volunteer',
        deletedAt: null,
        ...(cities ? { assignedCity: { in: cities } } : {}),
      },
      select: {
        id: true,
        name: true,
        maxActiveCases: true,
        assignedCases: {
          where: { status: { notIn: [CaseStatus.RESOLVED, CaseStatus.CLOSED] } },
        },
      },
    });

    return volunteers.map((v) => ({
      volunteerId: v.id,
      volunteerName: v.name,
      assignedCases: v.assignedCases.length,
      capacity: v.maxActiveCases || 5,
      utilisation: Math.round(
        ((v.assignedCases.length / (v.maxActiveCases || 5)) * 100) | 0,
      ),
    }));
  }

  async getCaseStateHistory(
    actor: AuthenticatedUser,
    from?: Date,
    to?: Date,
    city?: string,
  ): Promise<CaseStateHistoryReportRow[]> {
    const cities = this.resolveCityFilter(actor, city);
    const occurredAt = this.dateRangeFilter(from, to);

    const rows = await this.prisma.caseStateHistory.findMany({
      where: {
        ...(occurredAt ? { occurredAt } : {}),
        ...(cities ? { case: { city: { in: cities } } } : {}),
      },
      select: {
        caseId: true,
        fromState: true,
        toState: true,
        reason: true,
        occurredAt: true,
        actorUserId: true,
      },
      orderBy: { occurredAt: 'desc' },
    });

    const actorIds = [...new Set(rows.map((r) => r.actorUserId).filter((id): id is string => Boolean(id)))];
    const actors = actorIds.length
      ? await this.prisma.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
      : [];
    const actorNameById = new Map(actors.map((a) => [a.id, a.name]));

    return rows.map((r) => ({
      caseId: r.caseId,
      fromState: r.fromState ?? '',
      toState: r.toState,
      actorName: r.actorUserId ? actorNameById.get(r.actorUserId) ?? 'Unknown' : 'System',
      reason: r.reason ?? '',
      occurredAt: r.occurredAt.toISOString(),
    }));
  }

  async getAIInteractionLog(
    actor: AuthenticatedUser,
    from?: Date,
    to?: Date,
    city?: string,
  ): Promise<AIInteractionReportRow[]> {
    const cities = this.resolveCityFilter(actor, city);
    const createdAt = this.dateRangeFilter(from, to);

    // AIInteractionLog.caseId is a plain scalar column (no Prisma relation to
    // Case), so city-scoping can't be expressed as a nested `case: {...}`
    // filter like the other reports — resolve in-scope case IDs first.
    let caseIdFilter: Prisma.StringFilter | undefined;
    if (cities) {
      const casesInScope = await this.prisma.case.findMany({
        where: { city: { in: cities } },
        select: { id: true },
      });
      caseIdFilter = { in: casesInScope.map((c) => c.id) };
    }

    const rows = await this.prisma.aIInteractionLog.findMany({
      where: {
        ...(createdAt ? { createdAt } : {}),
        ...(caseIdFilter ? { caseId: caseIdFilter } : {}),
      },
      select: {
        id: true,
        caseId: true,
        feature: true,
        status: true,
        reasonCode: true,
        latencyMs: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((r) => ({
      id: r.id,
      caseId: r.caseId ?? '',
      feature: r.feature,
      status: r.status,
      reasonCode: r.reasonCode ?? '',
      latencyMs: r.latencyMs ?? 0,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
