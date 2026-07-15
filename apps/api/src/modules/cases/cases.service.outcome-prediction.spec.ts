import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserRole } from '@legalaid/shared';
import { CasesService } from './cases.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('CasesService.getOutcomePrediction', () => {
  let service: CasesService;
  let prisma: {
    case: { findUnique: jest.Mock; findMany: jest.Mock };
  };

  const supervisor: AuthenticatedUser = {
    userId: 'sup-1',
    role: UserRole.supervisor,
    scope: { cities: ['Cairo'], domains: ['tenancy'] },
  };

  const baseCase = {
    id: 'case-1',
    domain: 'tenancy',
    city: 'Cairo',
    status: 'IN_PROGRESS',
    ownerUserId: 'citizen-1',
    assignedVolunteerId: 'vol-1',
  };

  beforeEach(async () => {
    prisma = {
      case: {
        findUnique: jest.fn().mockResolvedValue(baseCase),
        findMany: jest.fn(),
      },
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

  it('returns a medium/no-comparison result when the case has no domain yet', async () => {
    prisma.case.findUnique.mockResolvedValue({ ...baseCase, domain: null });

    const result = await service.getOutcomePrediction(supervisor, 'case-1');

    expect(result.likelihood).toBe('medium');
    expect(result.rationale).toMatch(/not yet been classified/);
    expect(prisma.case.findMany).not.toHaveBeenCalled();
  });

  it('uses the city-scoped pool when it meets the minimum sample size', async () => {
    prisma.case.findMany.mockResolvedValueOnce(
      Array.from({ length: 8 }, (_, i) => ({ outcome: i < 6 ? 'favourable' : 'unfavourable' })),
    );

    const result = await service.getOutcomePrediction(supervisor, 'case-1');

    expect(prisma.case.findMany).toHaveBeenCalledTimes(1);
    expect(result.likelihood).toBe('high'); // 6/8 = 75%
    expect(result.rationale).toContain('cases in Cairo');
    expect(result.rationale).toContain('75%');
  });

  it('falls back to domain-only pool when the city-scoped sample is too small', async () => {
    prisma.case.findMany
      .mockResolvedValueOnce([{ outcome: 'favourable' }, { outcome: 'unfavourable' }]) // city-scoped: 2 rows, below MIN_SAMPLE_SIZE
      .mockResolvedValueOnce(
        Array.from({ length: 10 }, (_, i) => ({ outcome: i < 2 ? 'favourable' : 'unfavourable' })),
      );

    const result = await service.getOutcomePrediction(supervisor, 'case-1');

    expect(prisma.case.findMany).toHaveBeenCalledTimes(2);
    expect(result.likelihood).toBe('low'); // 2/10 = 20%
    expect(result.rationale).toContain('across all cities');
  });

  it('returns a medium/no-history result when there is no resolved history at all', async () => {
    prisma.case.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    const result = await service.getOutcomePrediction(supervisor, 'case-1');

    expect(result.likelihood).toBe('medium');
    expect(result.rationale).toMatch(/No resolved tenancy cases yet/);
  });
});
