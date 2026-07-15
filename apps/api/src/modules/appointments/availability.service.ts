import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAvailabilityDto } from './dto/create-availability.dto';

@Injectable()
export class AvailabilityService {
  constructor(private prisma: PrismaService) {}

  async createAvailability(volunteerId: string, dto: CreateAvailabilityDto) {
    return this.prisma.volunteerAvailability.create({
      data: {
        volunteerId,
        weekday: dto.weekday,
        startTime: new Date(`2000-01-01T${dto.startTime}`),
        endTime: new Date(`2000-01-01T${dto.endTime}`),
        timezone: dto.timezone,
        effectiveFrom: dto.effectiveFrom ? new Date(dto.effectiveFrom) : null,
        effectiveUntil: dto.effectiveUntil ? new Date(dto.effectiveUntil) : null,
      },
    });
  }

  async getAvailabilityForVolunteer(volunteerId: string) {
    return this.prisma.volunteerAvailability.findMany({
      where: { volunteerId },
      orderBy: { weekday: 'asc' },
    });
  }

  async updateAvailability(
    availabilityId: string,
    volunteerId: string,
    dto: Partial<CreateAvailabilityDto>,
  ) {
    return this.prisma.volunteerAvailability.updateMany({
      where: { id: availabilityId, volunteerId },
      data: {
        weekday: dto.weekday,
        startTime: dto.startTime ? new Date(`2000-01-01T${dto.startTime}`) : undefined,
        endTime: dto.endTime ? new Date(`2000-01-01T${dto.endTime}`) : undefined,
        timezone: dto.timezone,
      },
    });
  }

  async deleteAvailability(availabilityId: string, volunteerId: string) {
    return this.prisma.volunteerAvailability.deleteMany({
      where: { id: availabilityId, volunteerId },
    });
  }
}
