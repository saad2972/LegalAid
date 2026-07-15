import { randomBytes, createHash } from 'crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Prisma, User } from '@legalaid/database';
import { CaseStatus, ErrorCode, LegalDomain, UserDto, UserRole } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { UpdateMeDto } from './dto/update-me.dto';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { CreateInviteDto } from './dto/create-invite.dto';

const INVITE_TTL_HOURS = 72;
const OPEN_CASE_STATUSES: CaseStatus[] = [
  CaseStatus.NEW,
  CaseStatus.TRIAGED,
  CaseStatus.ASSIGNED,
  CaseStatus.IN_PROGRESS,
  CaseStatus.AWAITING_CITIZEN,
];

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return toUserDto(user);
  }

  async updateMe(userId: string, dto: UpdateMeDto): Promise<UserDto> {
    const user = await this.prisma.user.update({ where: { id: userId }, data: dto });
    return toUserDto(user);
  }

  async list(
    actor: AuthenticatedUser,
    page: number,
    pageSize: number,
    filters: { role?: UserRole; city?: string } = {},
  ): Promise<PaginatedResult<UserDto>> {
    // Admin sees everyone (optionally narrowed by role/city — User Management
    // page); supervisor sees only volunteers within their supervised cities
    // (PRD §3.3 "Other Users: R+ (their volunteers)"), and never reads
    // `filters` at all — supervisor's scope is not client-selectable.
    // Service-layer filter, not a generic scope guard — mirrors the FR-009
    // pattern used for cases.
    const where: Prisma.UserWhereInput =
      actor.role === UserRole.admin
        ? {
            deletedAt: null,
            ...(filters.role ? { role: filters.role } : {}),
            ...(filters.city ? { OR: [{ assignedCity: filters.city }, { supervisedCities: { has: filters.city } }] } : {}),
          }
        : {
            deletedAt: null,
            role: UserRole.volunteer,
            assignedCity: { in: actor.scope.cities },
          };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, skip: (page - 1) * pageSize, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.user.count({ where }),
    ]);

    // Active-case counts, computed the same way reports.getUtilisation() does
    // (open == not resolved/closed), so volunteer-capacity UIs show real numbers
    // instead of a hardcoded placeholder.
    const volunteerIds = items.filter((u) => u.role === UserRole.volunteer).map((u) => u.id);
    const [activeCaseCounts, resolvedCases] = await Promise.all([
      volunteerIds.length
        ? this.prisma.case.groupBy({
            by: ['assignedVolunteerId'],
            where: { assignedVolunteerId: { in: volunteerIds }, status: { in: OPEN_CASE_STATUSES } },
            _count: { id: true },
          })
        : [],
      // Resolution-time performance metrics for the Volunteer Roster — same
      // day-diff math as reports.service.ts getResolutionTime(), just grouped
      // per volunteer instead of platform-wide.
      volunteerIds.length
        ? this.prisma.case.findMany({
            where: {
              assignedVolunteerId: { in: volunteerIds },
              status: { in: [CaseStatus.RESOLVED, CaseStatus.CLOSED] },
              resolvedAt: { not: null },
            },
            select: { assignedVolunteerId: true, createdAt: true, resolvedAt: true },
          })
        : [],
    ]);
    const activeCaseCountByVolunteer = new Map(
      activeCaseCounts.map((row) => [row.assignedVolunteerId, row._count.id]),
    );

    const resolutionDaysByVolunteer = new Map<string, number[]>();
    resolvedCases.forEach((c) => {
      if (!c.assignedVolunteerId || !c.resolvedAt) return;
      const days = Math.ceil((c.resolvedAt.getTime() - c.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      const list = resolutionDaysByVolunteer.get(c.assignedVolunteerId) ?? [];
      list.push(days);
      resolutionDaysByVolunteer.set(c.assignedVolunteerId, list);
    });

    return {
      items: items.map((u) => {
        if (u.role !== UserRole.volunteer) return toUserDto(u);

        const resolutionDays = resolutionDaysByVolunteer.get(u.id) ?? [];
        const avgResolutionDays = resolutionDays.length
          ? Math.round((resolutionDays.reduce((sum, d) => sum + d, 0) / resolutionDays.length) * 10) / 10
          : null;

        return toUserDto(u, activeCaseCountByVolunteer.get(u.id) ?? 0, resolutionDays.length, avgResolutionDays);
      }),
      page,
      pageSize,
      total,
    };
  }

  async create(dto: CreateUserDto): Promise<UserDto> {
    const passwordHash = await argon2.hash(dto.password);

    try {
      const user = await this.prisma.user.create({
        data: {
          email: dto.email.toLowerCase(),
          passwordHash,
          role: dto.role,
          name: dto.name,
          phone: dto.phone,
          supervisedCities: dto.role === UserRole.supervisor ? dto.supervisedCities ?? [] : [],
          supervisedDomains: dto.role === UserRole.supervisor ? dto.supervisedDomains ?? [] : [],
        },
      });
      return toUserDto(user);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: ErrorCode.EMAIL_ALREADY_EXISTS,
          message: 'An account with this email already exists.',
        });
      }
      throw err;
    }
  }

  async update(targetId: string, dto: UpdateUserDto): Promise<UserDto> {
    await this.findActiveOrThrow(targetId);
    const user = await this.prisma.user.update({ where: { id: targetId }, data: dto });
    return toUserDto(user);
  }

  async softDelete(actor: AuthenticatedUser, targetId: string): Promise<void> {
    if (actor.userId === targetId) {
      throw new ConflictException({
        code: ErrorCode.SELF_DELETE_FORBIDDEN,
        message: 'You cannot delete your own account.',
      });
    }

    const target = await this.findActiveOrThrow(targetId);

    if (target.role === UserRole.volunteer) {
      const activeCaseCount = await this.prisma.case.count({
        where: { assignedVolunteerId: targetId, status: { in: OPEN_CASE_STATUSES } },
      });
      if (activeCaseCount > 0) {
        throw new ConflictException({
          code: ErrorCode.USER_HAS_ACTIVE_CASES,
          message: 'This volunteer has active cases assigned. Reassign them before deleting this account.',
        });
      }
    }

    await this.prisma.user.update({ where: { id: targetId }, data: { deletedAt: new Date() } });
  }

  async setCapacity(actor: AuthenticatedUser, targetId: string, maxActiveCases: number): Promise<UserDto> {
    const target = await this.findActiveOrThrow(targetId);

    if (actor.role === UserRole.supervisor && !this.isVolunteerInSupervisorScope(actor, target)) {
      // FR-009 scope-miss semantics: 404, not 403, so scope is never leaked.
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Volunteer not found.' });
    }

    const updated = await this.prisma.user.update({ where: { id: targetId }, data: { maxActiveCases } });
    return toUserDto(updated);
  }

  async createInvite(actor: AuthenticatedUser, dto: CreateInviteDto): Promise<{ token: string; expiresAt: Date }> {
    // Judgment call: the RBAC matrix marks "Other Users" C as admin-only, but invites
    // are narrower than general user creation. A supervisor issuing an invite for a
    // domain/city they don't supervise would let them grow volunteer coverage outside
    // their own remit, so supervisors are restricted to their own scope; admins are not.
    if (actor.role === UserRole.supervisor) {
      const outOfScope = !actor.scope.cities.includes(dto.city);
      if (outOfScope) {
        throw new NotFoundException({
          code: ErrorCode.NOT_FOUND,
          message: 'You can only invite volunteers within your supervised cities.',
        });
      }
    }

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);

    await this.prisma.inviteToken.create({
      data: {
        tokenHash,
        email: dto.email.toLowerCase(),
        domains: [],
        city: dto.city,
        issuedByUserId: actor.userId,
        expiresAt,
      },
    });

    // The one and only time the raw token is ever visible — no working email system
    // exists yet to send it automatically, so returning it here is the pragmatic MVP
    // path; whoever issued it copies the link/token to the volunteer out-of-band.
    return { token: rawToken, expiresAt };
  }

  async listInvites(actor: AuthenticatedUser) {
    const where: Prisma.InviteTokenWhereInput = actor.role === UserRole.admin ? {} : { issuedByUserId: actor.userId };

    return this.prisma.inviteToken.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        domains: true,
        city: true,
        issuedByUserId: true,
        expiresAt: true,
        consumedAt: true,
        createdAt: true,
      },
    });
  }

  private async findActiveOrThrow(id: string): Promise<User> {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'User not found.' });
    }
    return user;
  }

  private isVolunteerInSupervisorScope(actor: AuthenticatedUser, target: User): boolean {
    return !!target.assignedCity && actor.scope.cities.includes(target.assignedCity);
  }
}

function toUserDto(
  user: User,
  activeCaseCount: number | null = null,
  resolvedCaseCount: number | null = null,
  avgResolutionDays: number | null = null,
): UserDto {
  return {
    id: user.id,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
    phone: user.phone,
    isActive: user.isActive,
    assignedDomains: user.assignedDomains as LegalDomain[],
    assignedCity: user.assignedCity,
    maxActiveCases: user.maxActiveCases,
    supervisedCities: user.supervisedCities,
    supervisedDomains: user.supervisedDomains as LegalDomain[],
    createdAt: user.createdAt.toISOString(),
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    activeCaseCount,
    resolvedCaseCount,
    avgResolutionDays,
  };
}
