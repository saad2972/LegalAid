import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CasesService } from './cases.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('CasesService.getCityCapacityBottlenecks', () => {
  let service: CasesService;
  let prisma: { user: { findMany: jest.Mock } };

  beforeEach(async () => {
    prisma = { user: { findMany: jest.fn() } };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CasesService,
        { provide: PrismaService, useValue: prisma },
        { provide: EventEmitter2, useValue: { emit: jest.fn() } },
        { provide: AIService, useValue: {} },
        { provide: NotificationsService, useValue: {} },
      ],
    }).compile();

    service = module.get(CasesService);
  });

  it('flags a city whose total assigned/capacity exceeds 90%', async () => {
    prisma.user.findMany.mockResolvedValue([
      { assignedCity: 'Cairo', maxActiveCases: 5, assignedCases: Array(5).fill({}) }, // 100%
      { assignedCity: 'Giza', maxActiveCases: 10, assignedCases: Array(3).fill({}) }, // 30%
    ]);

    const result = await service.getCityCapacityBottlenecks();

    expect(result).toEqual([{ city: 'Cairo', assignedCases: 5, capacity: 5, utilisation: 100 }]);
  });

  it('sums multiple volunteers within the same city before computing utilisation', async () => {
    prisma.user.findMany.mockResolvedValue([
      { assignedCity: 'Cairo', maxActiveCases: 5, assignedCases: Array(5).fill({}) },
      { assignedCity: 'Cairo', maxActiveCases: 5, assignedCases: Array(4).fill({}) },
    ]);

    const result = await service.getCityCapacityBottlenecks();

    // 9 assigned / 10 capacity = 90%, not > 90%, so should NOT be flagged
    expect(result).toEqual([]);
  });

  it('returns an empty array when no city exceeds the threshold', async () => {
    prisma.user.findMany.mockResolvedValue([
      { assignedCity: 'Cairo', maxActiveCases: 5, assignedCases: Array(2).fill({}) },
    ]);

    const result = await service.getCityCapacityBottlenecks();

    expect(result).toEqual([]);
  });

  it('sorts multiple flagged cities by descending utilisation', async () => {
    prisma.user.findMany.mockResolvedValue([
      { assignedCity: 'HighCity', maxActiveCases: 5, assignedCases: Array(5).fill({}) }, // 100%
      { assignedCity: 'MediumCity', maxActiveCases: 10, assignedCases: Array(10).fill({}) }, // 100%
      { assignedCity: 'JustOverCity', maxActiveCases: 20, assignedCases: Array(19).fill({}) }, // 95%
    ]);

    const result = await service.getCityCapacityBottlenecks();

    expect(result.map((r) => r.city)).toEqual(['HighCity', 'MediumCity', 'JustOverCity']);
  });
});
