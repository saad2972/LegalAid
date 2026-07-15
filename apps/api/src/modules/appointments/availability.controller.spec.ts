import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('AvailabilityController', () => {
  let controller: AvailabilityController;
  let service: {
    createAvailability: jest.Mock;
    getAvailabilityForVolunteer: jest.Mock;
    updateAvailability: jest.Mock;
    deleteAvailability: jest.Mock;
  };

  const user: AuthenticatedUser = {
    userId: 'vol-1',
    role: UserRole.volunteer,
    scope: { cities: [], domains: [] },
  };

  beforeEach(async () => {
    service = {
      createAvailability: jest.fn(),
      getAvailabilityForVolunteer: jest.fn(),
      updateAvailability: jest.fn(),
      deleteAvailability: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AvailabilityController],
      providers: [{ provide: AvailabilityService, useValue: service }],
    }).compile();

    controller = module.get(AvailabilityController);
  });

  describe('createAvailability', () => {
    it('delegates to service.createAvailability with the user id and dto', async () => {
      const dto = { weekday: 1, startTime: '09:00:00', endTime: '10:00:00', timezone: 'UTC' };
      const created = { id: 'avail-1', ...dto };
      service.createAvailability.mockResolvedValue(created);

      const result = await controller.createAvailability(dto as any, user);

      expect(service.createAvailability).toHaveBeenCalledWith(user.userId, dto);
      expect(result).toEqual(created);
    });
  });

  describe('getOwnAvailability', () => {
    it('delegates to service.getAvailabilityForVolunteer with the user id', async () => {
      const rows = [{ id: 'avail-1' }, { id: 'avail-2' }];
      service.getAvailabilityForVolunteer.mockResolvedValue(rows);

      const result = await controller.getOwnAvailability(user);

      expect(service.getAvailabilityForVolunteer).toHaveBeenCalledWith(user.userId);
      expect(result).toEqual(rows);
    });
  });

  describe('updateAvailability', () => {
    it('updates and returns success when the record belongs to the volunteer', async () => {
      service.getAvailabilityForVolunteer.mockResolvedValue([{ id: 'avail-1' }]);
      service.updateAvailability.mockResolvedValue({ count: 1 });

      const dto = { weekday: 2 };
      const result = await controller.updateAvailability('avail-1', dto as any, user);

      expect(service.getAvailabilityForVolunteer).toHaveBeenCalledWith(user.userId);
      expect(service.updateAvailability).toHaveBeenCalledWith('avail-1', user.userId, dto);
      expect(result).toEqual({ success: true });
    });

    it('throws NotFoundException when the availability id is not owned by the volunteer', async () => {
      service.getAvailabilityForVolunteer.mockResolvedValue([{ id: 'some-other-id' }]);

      await expect(
        controller.updateAvailability('avail-1', {} as any, user),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(service.updateAvailability).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the update matches zero rows', async () => {
      service.getAvailabilityForVolunteer.mockResolvedValue([{ id: 'avail-1' }]);
      service.updateAvailability.mockResolvedValue({ count: 0 });

      await expect(
        controller.updateAvailability('avail-1', {} as any, user),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteAvailability', () => {
    it('deletes and returns success when a row is removed', async () => {
      service.deleteAvailability.mockResolvedValue({ count: 1 });

      const result = await controller.deleteAvailability('avail-1', user);

      expect(service.deleteAvailability).toHaveBeenCalledWith('avail-1', user.userId);
      expect(result).toEqual({ success: true });
    });

    it('throws NotFoundException when no row is removed', async () => {
      service.deleteAvailability.mockResolvedValue({ count: 0 });

      await expect(controller.deleteAvailability('avail-1', user)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
