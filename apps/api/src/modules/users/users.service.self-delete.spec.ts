import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('UsersService.softDelete self-deletion guard', () => {
  let service: UsersService;
  let prisma: {
    user: { findFirst: jest.Mock; update: jest.Mock };
    case: { count: jest.Mock };
  };

  const admin: AuthenticatedUser = { userId: 'admin-1', role: UserRole.admin, scope: { cities: [], domains: [] } };

  beforeEach(async () => {
    prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'other-user', role: UserRole.supervisor }),
        update: jest.fn(),
      },
      case: { count: jest.fn().mockResolvedValue(0) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(UsersService);
  });

  it('refuses when the actor targets their own account', async () => {
    await expect(service.softDelete(admin, admin.userId)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.findFirst).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('allows deleting a different user', async () => {
    await service.softDelete(admin, 'other-user');

    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'other-user' } }),
    );
  });
});
