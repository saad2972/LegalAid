import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@legalaid/shared';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('MessagesController', () => {
  let controller: MessagesController;
  let service: { create: jest.Mock; list: jest.Mock; listSince: jest.Mock };

  const volunteerUser: AuthenticatedUser = {
    userId: 'vol-1',
    role: UserRole.volunteer,
    scope: { cities: ['Cairo'], domains: ['housing'] },
  };

  beforeEach(async () => {
    service = { create: jest.fn(), list: jest.fn(), listSince: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MessagesController],
      providers: [{ provide: MessagesService, useValue: service }],
    }).compile();

    controller = module.get(MessagesController);
  });

  it('create delegates to service.create with user, caseId, and dto', async () => {
    const dto = { body: 'Hello there', isInternal: false } as any;
    service.create.mockResolvedValue({ id: 'msg-1', body: 'Hello there' });

    const result = await controller.create(volunteerUser, 'case-1', dto);

    expect(service.create).toHaveBeenCalledWith(volunteerUser, 'case-1', dto);
    expect(result).toEqual({ id: 'msg-1', body: 'Hello there' });
  });

  it('list delegates to service.list with user and caseId', async () => {
    service.list.mockResolvedValue([{ id: 'msg-1' }, { id: 'msg-2' }]);

    const result = await controller.list(volunteerUser, 'case-1');

    expect(service.list).toHaveBeenCalledWith(volunteerUser, 'case-1');
    expect(result).toEqual([{ id: 'msg-1' }, { id: 'msg-2' }]);
  });

  it('listSince delegates to service.listSince with user, caseId, and query.ts', async () => {
    const query = { ts: '2026-07-01T00:00:00.000Z' } as any;
    service.listSince.mockResolvedValue([{ id: 'msg-3' }]);

    const result = await controller.listSince(volunteerUser, 'case-1', query);

    expect(service.listSince).toHaveBeenCalledWith(volunteerUser, 'case-1', query.ts);
    expect(result).toEqual([{ id: 'msg-3' }]);
  });
});
