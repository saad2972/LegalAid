import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@legalaid/shared';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('UsersController', () => {
  let controller: UsersController;
  let service: {
    getMe: jest.Mock;
    updateMe: jest.Mock;
    list: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    softDelete: jest.Mock;
    setCapacity: jest.Mock;
    createInvite: jest.Mock;
    listInvites: jest.Mock;
  };

  const adminUser: AuthenticatedUser = { userId: 'admin-1', role: UserRole.admin, scope: { cities: [], domains: [] } };
  const supervisorUser: AuthenticatedUser = {
    userId: 'sup-1',
    role: UserRole.supervisor,
    scope: { cities: ['Cairo'], domains: ['housing'] },
  };

  beforeEach(async () => {
    service = {
      getMe: jest.fn(),
      updateMe: jest.fn(),
      list: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      setCapacity: jest.fn(),
      createInvite: jest.fn(),
      listInvites: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = module.get(UsersController);
  });

  it('getMe delegates to service.getMe with the current user id', () => {
    service.getMe.mockReturnValue({ id: 'admin-1', name: 'Admin' });

    const result = controller.getMe(adminUser);

    expect(service.getMe).toHaveBeenCalledWith('admin-1');
    expect(result).toEqual({ id: 'admin-1', name: 'Admin' });
  });

  it('updateMe delegates to service.updateMe with user id and dto', () => {
    const dto = { name: 'New Name', phone: '+201000000000' } as any;
    service.updateMe.mockReturnValue({ id: 'admin-1', name: 'New Name' });

    const result = controller.updateMe(adminUser, dto);

    expect(service.updateMe).toHaveBeenCalledWith('admin-1', dto);
    expect(result).toEqual({ id: 'admin-1', name: 'New Name' });
  });

  it('list delegates to service.list with defaulted page/pageSize', () => {
    service.list.mockReturnValue({ items: [], total: 0 });

    const result = controller.list(supervisorUser, {} as any);

    expect(service.list).toHaveBeenCalledWith(supervisorUser, 1, 20, { role: undefined, city: undefined });
    expect(result).toEqual({ items: [], total: 0 });
  });

  it('list forwards explicit page and pageSize from the query', () => {
    service.list.mockReturnValue({ items: [], total: 0 });

    controller.list(supervisorUser, { page: 3, pageSize: 50 } as any);

    expect(service.list).toHaveBeenCalledWith(supervisorUser, 3, 50, { role: undefined, city: undefined });
  });

  it('list forwards role and city filters from the query', () => {
    service.list.mockReturnValue({ items: [], total: 0 });

    controller.list(adminUser, { role: UserRole.volunteer, city: 'Cairo' } as any);

    expect(service.list).toHaveBeenCalledWith(adminUser, 1, 20, { role: UserRole.volunteer, city: 'Cairo' });
  });

  it('create delegates to service.create with the dto', () => {
    const dto = { email: 'new@example.com', role: UserRole.supervisor } as any;
    service.create.mockResolvedValue({ id: 'new-user' });

    const result = controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(result).resolves.toEqual({ id: 'new-user' });
  });

  it('update delegates to service.update with id and dto', () => {
    const dto = { isActive: false } as any;
    service.update.mockReturnValue({ id: 'user-2', isActive: false });

    const result = controller.update('user-2', dto);

    expect(service.update).toHaveBeenCalledWith('user-2', dto);
    expect(result).toEqual({ id: 'user-2', isActive: false });
  });

  it('remove delegates to service.softDelete with actor and id', () => {
    service.softDelete.mockReturnValue({ id: 'user-3', deletedAt: new Date() });

    const result = controller.remove(adminUser, 'user-3');

    expect(service.softDelete).toHaveBeenCalledWith(adminUser, 'user-3');
    expect(result).toBeDefined();
  });

  it('setCapacity delegates to service.setCapacity with user, id, and maxActiveCases', () => {
    const dto = { maxActiveCases: 7 };
    service.setCapacity.mockReturnValue({ id: 'vol-1', maxActiveCases: 7 });

    const result = controller.setCapacity(supervisorUser, 'vol-1', dto);

    expect(service.setCapacity).toHaveBeenCalledWith(supervisorUser, 'vol-1', 7);
    expect(result).toEqual({ id: 'vol-1', maxActiveCases: 7 });
  });

  it('createInvite delegates to service.createInvite with user and dto', () => {
    const dto = { email: 'invitee@example.com', role: UserRole.volunteer } as any;
    service.createInvite.mockReturnValue({ token: 'raw-token' });

    const result = controller.createInvite(supervisorUser, dto);

    expect(service.createInvite).toHaveBeenCalledWith(supervisorUser, dto);
    expect(result).toEqual({ token: 'raw-token' });
  });

  it('listInvites delegates to service.listInvites with user', () => {
    service.listInvites.mockReturnValue([{ id: 'invite-1' }]);

    const result = controller.listInvites(supervisorUser);

    expect(service.listInvites).toHaveBeenCalledWith(supervisorUser);
    expect(result).toEqual([{ id: 'invite-1' }]);
  });
});
