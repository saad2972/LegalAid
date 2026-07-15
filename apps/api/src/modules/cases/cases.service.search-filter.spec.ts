import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserRole } from '@legalaid/shared';
import { CasesService } from './cases.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AIService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('CasesService.list search filter', () => {
  let service: CasesService;
  let prisma: { case: { findMany: jest.Mock; count: jest.Mock } };

  const admin: AuthenticatedUser = { userId: 'admin-1', role: UserRole.admin, scope: { cities: [], domains: [] } };
  const volunteer: AuthenticatedUser = {
    userId: 'vol-1',
    role: UserRole.volunteer,
    scope: { cities: ['Cairo'], domains: ['tenancy'] },
  };

  beforeEach(async () => {
    prisma = {
      case: { findMany: jest.fn().mockResolvedValue([]), count: jest.fn().mockResolvedValue(0) },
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

  it('admin: searching by a valid UUID includes an id-equals clause alongside citizen-name', async () => {
    const uuid = '11111111-2222-3333-4444-555555555555';
    await service.list(admin, { search: uuid } as any);

    const where = prisma.case.findMany.mock.calls[0][0].where;
    expect(where.AND[0].OR).toEqual(
      expect.arrayContaining([
        { owner: { name: { contains: uuid, mode: 'insensitive' } } },
        { id: { equals: uuid } },
      ]),
    );
  });

  it('admin: searching by a non-UUID string only searches citizen name (never touches the uuid column)', async () => {
    await service.list(admin, { search: 'Jane' } as any);

    const where = prisma.case.findMany.mock.calls[0][0].where;
    expect(where.AND[0].OR).toEqual([{ owner: { name: { contains: 'Jane', mode: 'insensitive' } } }]);
  });

  it('volunteer: search still applies without being clobbered by the mine/queue OR clause', async () => {
    await service.list(volunteer, { search: 'Jane' } as any);

    const where = prisma.case.findMany.mock.calls[0][0].where;
    // The volunteer branch's own OR: [mine, queue] must still be present...
    expect(where.OR).toEqual([
      { assignedVolunteerId: 'vol-1' },
      { status: 'TRIAGED', city: { in: ['Cairo'] } },
    ]);
    // ...alongside the search AND clause, not overwritten by it.
    expect(where.AND[0].OR).toEqual([{ owner: { name: { contains: 'Jane', mode: 'insensitive' } } }]);
  });
});
