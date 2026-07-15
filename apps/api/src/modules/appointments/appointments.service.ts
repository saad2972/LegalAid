import { Injectable, ConflictException, BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service';
import { AppEvents, AppointmentCreatedEvent } from '../../events/app-events';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@Injectable()
export class AppointmentsService {
  constructor(
    private prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createAppointment(caseId: string, citizenId: string, dto: CreateAppointmentDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(startsAt.getTime() + dto.durationMinutes * 60 * 1000);

    // Check for overlap with active appointments for this volunteer
    const overlaps = await this.prisma.appointment.findMany({
      where: {
        volunteerId: dto.volunteerId,
        status: { in: ['pending', 'confirmed'] },
        OR: [
          { startsAt: { lt: endsAt } },
          { endsAt: { gt: startsAt } },
        ],
      },
    });

    if (overlaps.length > 0) {
      throw new ConflictException({
        code: 'SLOT_CONFLICT',
        message: 'This time slot overlaps an existing appointment.',
      });
    }

    const appointment = await this.prisma.appointment.create({
      data: {
        caseId,
        citizenId,
        volunteerId: dto.volunteerId,
        startsAt,
        endsAt,
        durationMinutes: dto.durationMinutes,
        notes: dto.notes || null,
        status: 'pending',
      },
    });

    this.eventEmitter.emit(AppEvents.APPOINTMENT_CREATED, {
      appointmentId: appointment.id,
      caseId,
      volunteerId: dto.volunteerId,
      citizenId,
      startsAt,
    } satisfies AppointmentCreatedEvent);

    return appointment;
  }

  async getAppointmentsForCase(caseId: string) {
    return this.prisma.appointment.findMany({
      where: { caseId },
      orderBy: { startsAt: 'asc' },
    });
  }

  async getAppointmentById(appointmentId: string) {
    return this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });
  }

  async updateAppointment(appointmentId: string, dto: UpdateAppointmentDto) {
    return this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: dto.status,
        notes: dto.notes,
      },
    });
  }

  async cancelAppointment(appointmentId: string, reason?: string) {
    return this.prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: 'cancelled',
        notes: reason ? `Cancelled: ${reason}` : null,
      },
    });
  }

  async getUpcomingVolunteerAppointments(volunteerId: string) {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        volunteerId,
        status: { in: ['pending', 'confirmed'] },
        startsAt: { gte: new Date() },
      },
      include: {
        case: { select: { title: true, ownerUserId: true } },
      },
      orderBy: { startsAt: 'asc' },
    });

    const citizenIds = [...new Set(appointments.map((a) => a.case.ownerUserId))];
    const citizens = await this.prisma.user.findMany({
      where: { id: { in: citizenIds } },
      select: { id: true, name: true },
    });
    const citizenNameById = new Map(citizens.map((c) => [c.id, c.name]));

    return appointments.map((a) => ({
      ...a,
      caseTitle: a.case.title,
      citizenName: citizenNameById.get(a.case.ownerUserId) ?? null,
    }));
  }

  async getUpcomingCitizenAppointments(citizenId: string) {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        citizenId,
        status: { in: ['pending', 'confirmed'] },
        startsAt: { gte: new Date() },
      },
      include: {
        case: { select: { title: true } },
      },
      orderBy: { startsAt: 'asc' },
    });

    const volunteerIds = [...new Set(appointments.map((a) => a.volunteerId))];
    const volunteers = await this.prisma.user.findMany({
      where: { id: { in: volunteerIds } },
      select: { id: true, name: true },
    });
    const volunteerNameById = new Map(volunteers.map((v) => [v.id, v.name]));

    return appointments.map((a) => ({
      ...a,
      caseTitle: a.case.title,
      volunteerName: volunteerNameById.get(a.volunteerId) ?? null,
    }));
  }
}
