import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Prisma, VolunteerApplication } from '@legalaid/database';
import { ApplicationStatus, ErrorCode, LegalDomain, UserRole, VolunteerApplicationDto } from '@legalaid/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { CitiesService } from '../config/cities.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { CreateVolunteerApplicationDto } from './dto/create-volunteer-application.dto';

@Injectable()
export class VolunteerApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly citiesService: CitiesService,
  ) {}

  async apply(dto: CreateVolunteerApplicationDto): Promise<{ message: string }> {
    const email = dto.email.toLowerCase();

    if (!this.citiesService.isValidCity(dto.city)) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'Select a valid city.',
      });
    }

    // Duplicate check spans both tables: an email already tied to a User (any role)
    // or to an existing pending application is rejected before we even hash the password.
    const [existingUser, existingApplication] = await Promise.all([
      this.prisma.user.findUnique({ where: { email } }),
      this.prisma.volunteerApplication.findUnique({ where: { email } }),
    ]);

    if (existingUser || existingApplication) {
      throw new ConflictException({
        code: ErrorCode.VALIDATION_FAILED,
        message: 'An account or application already exists for this email.',
      });
    }

    const passwordHash = await argon2.hash(dto.password);

    try {
      await this.prisma.volunteerApplication.create({
        data: {
          fullName: dto.fullName,
          email,
          barLicenseNumber: dto.barLicenseNumber,
          city: dto.city,
          passwordHash,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException({
          code: ErrorCode.VALIDATION_FAILED,
          message: 'An account or application already exists for this email.',
        });
      }
      throw err;
    }

    return { message: 'pending review' };
  }

  async list(actor: AuthenticatedUser, status?: ApplicationStatus): Promise<{ items: VolunteerApplicationDto[] }> {
    const where: Prisma.VolunteerApplicationWhereInput = {
      ...(status ? { status } : {}),
      // Mirrors the FR-009 scope pattern used for cases/users: a supervisor only
      // sees applications for cities they supervise. Domain is no longer part
      // of supervisor or volunteer scoping — city is the sole scope dimension.
      ...(actor.role === UserRole.supervisor ? { city: { in: actor.scope.cities } } : {}),
    };

    const applications = await this.prisma.volunteerApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return { items: applications.map(toVolunteerApplicationDto) };
  }

  async approve(actor: AuthenticatedUser, id: string): Promise<VolunteerApplicationDto> {
    const application = await this.findPendingInScopeOrThrow(actor, id);

    const result = await this.prisma.$transaction(async (tx) => {
      try {
        await tx.user.create({
          data: {
            email: application.email,
            passwordHash: application.passwordHash,
            role: UserRole.volunteer,
            name: application.fullName,
            assignedCity: application.city,
          },
        });
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          throw new ConflictException({
            code: ErrorCode.EMAIL_ALREADY_EXISTS,
            message: 'An account with this email already exists.',
          });
        }
        throw err;
      }

      return tx.volunteerApplication.update({
        where: { id: application.id },
        data: { status: ApplicationStatus.approved, reviewedBy: actor.userId, reviewedAt: new Date() },
      });
    });

    // No SMTP configured (architecture — no email system exists yet, same gap noted
    // for FR-002 invites): the applicant is NOT notified automatically. Whoever
    // approves this must inform the applicant out-of-band.
    return toVolunteerApplicationDto(result);
  }

  async reject(actor: AuthenticatedUser, id: string): Promise<VolunteerApplicationDto> {
    const application = await this.findPendingInScopeOrThrow(actor, id);

    const updated = await this.prisma.volunteerApplication.update({
      where: { id: application.id },
      data: { status: ApplicationStatus.rejected, reviewedBy: actor.userId, reviewedAt: new Date() },
    });

    return toVolunteerApplicationDto(updated);
  }

  private async findPendingInScopeOrThrow(actor: AuthenticatedUser, id: string): Promise<VolunteerApplication> {
    const application = await this.prisma.volunteerApplication.findUnique({ where: { id } });

    if (!application) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Application not found.' });
    }

    // Same 404-not-403 scope-miss convention as cases/users (FR-009): a supervisor
    // querying an out-of-scope application should not learn it exists. Scope is
    // city-only — domain no longer gates supervisor visibility.
    if (actor.role === UserRole.supervisor && !actor.scope.cities.includes(application.city)) {
      throw new NotFoundException({ code: ErrorCode.NOT_FOUND, message: 'Application not found.' });
    }

    if (application.status !== ApplicationStatus.pending) {
      throw new ConflictException({
        code: ErrorCode.APPLICATION_NOT_PENDING,
        message: 'This application has already been reviewed.',
      });
    }

    return application;
  }
}

function toVolunteerApplicationDto(application: VolunteerApplication): VolunteerApplicationDto {
  return {
    id: application.id,
    fullName: application.fullName,
    email: application.email,
    barLicenseNumber: application.barLicenseNumber,
    primaryDomain: application.primaryDomain as LegalDomain | null,
    city: application.city,
    status: application.status as ApplicationStatus,
    reviewedBy: application.reviewedBy,
    reviewedAt: application.reviewedAt ? application.reviewedAt.toISOString() : null,
    submittedAt: application.createdAt.toISOString(),
  };
}
