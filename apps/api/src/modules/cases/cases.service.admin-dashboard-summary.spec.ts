import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { CasesService } from './cases.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('CasesService.getAdminDashboardSummary', () => {
  let service: CasesService;
  let prisma: { case: { count: jest.Mock }; user: { count: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      case: { count: jest.fn() },
      user: { count: jest.fn() },
    };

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

  it('aggregates all 4 counts via separate count() queries', async () => {
    prisma.case.count.mockResolvedValueOnce(42).mockResolvedValueOnce(5);
    prisma.user.count.mockResolvedValueOnce(12).mockResolvedValueOnce(100);

    const result = await service.getAdminDashboardSummary();

    expect(result).toEqual({ totalActiveCases: 42, unassignedCases: 5, activeVolunteers: 12, totalUsers: 100 });
    expect(prisma.case.count).toHaveBeenCalledTimes(2);
    expect(prisma.user.count).toHaveBeenCalledTimes(2);
  });
});
