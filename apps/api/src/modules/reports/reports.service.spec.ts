import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { ReportsService } from './reports.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('ReportsService', () => {
  let service: ReportsService;
  let prisma: {
    case: { findMany: jest.Mock };
    user: { findMany: jest.Mock };
  };

  const supervisor: AuthenticatedUser = {
    userId: 'sup-1',
    role: UserRole.supervisor,
    scope: { cities: ['city-a'], domains: ['tenancy'] },
  };
  const admin: AuthenticatedUser = { userId: 'admin-1', role: UserRole.admin, scope: { cities: [], domains: [] } };

  beforeEach(async () => {
    prisma = {
      case: { findMany: jest.fn().mockResolvedValue([]) },
      user: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(ReportsService);
  });

  it('scopes a supervisor to their own city automatically', async () => {
    await service.getCaseVolume(supervisor);

    expect(prisma.case.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ city: { in: ['city-a'] } }) }),
    );
  });

  it('leaves an admin unfiltered when no city is requested', async () => {
    await service.getCaseVolume(admin);

    const callArg = prisma.case.findMany.mock.calls[0][0];
    expect(callArg.where.city).toBeUndefined();
  });

  it('lets an admin filter to a single city', async () => {
    await service.getCaseVolume(admin, undefined, undefined, 'domain', 'city-b');

    expect(prisma.case.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ city: { in: ['city-b'] } }) }),
    );
  });

  it('rejects a supervisor requesting a city outside their scope', async () => {
    await expect(service.getCaseVolume(supervisor, undefined, undefined, 'domain', 'city-z')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.case.findMany).not.toHaveBeenCalled();
  });

  it('allows a supervisor to explicitly request their own in-scope city', async () => {
    await service.getCaseVolume(supervisor, undefined, undefined, 'domain', 'city-a');

    expect(prisma.case.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ city: { in: ['city-a'] } }) }),
    );
  });
});
