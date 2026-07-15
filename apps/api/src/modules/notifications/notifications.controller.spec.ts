import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('NotificationsController', () => {
  let controller: NotificationsController;
  let service: {
    getNotifications: jest.Mock;
    getNotificationsSince: jest.Mock;
    markAsRead: jest.Mock;
  };

  const user: AuthenticatedUser = {
    userId: 'user-1',
    role: UserRole.citizen,
    scope: { cities: [], domains: [] },
  };

  beforeEach(async () => {
    service = {
      getNotifications: jest.fn(),
      getNotificationsSince: jest.fn(),
      markAsRead: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [{ provide: NotificationsService, useValue: service }],
    }).compile();

    controller = module.get(NotificationsController);
  });

  describe('getNotifications', () => {
    it('defaults the page size to 30 when no limit query param is given', async () => {
      const payload = { items: [], unreadCount: 0 };
      service.getNotifications.mockResolvedValue(payload);

      const result = await controller.getNotifications(user, undefined);

      expect(service.getNotifications).toHaveBeenCalledWith(user.userId, 30);
      expect(result).toEqual(payload);
    });

    it('parses a provided limit query param into an integer page size', async () => {
      service.getNotifications.mockResolvedValue({ items: [], unreadCount: 0 });

      await controller.getNotifications(user, '10');

      expect(service.getNotifications).toHaveBeenCalledWith(user.userId, 10);
    });
  });

  describe('getNotificationsSince', () => {
    it('throws NotFoundException when no ts query param is given', async () => {
      await expect(controller.getNotificationsSince('', user)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(service.getNotificationsSince).not.toHaveBeenCalled();
    });

    it('delegates to service.getNotificationsSince with a parsed Date', async () => {
      const rows = [{ id: 'n1' }];
      service.getNotificationsSince.mockResolvedValue(rows);
      const ts = '2026-07-01T00:00:00.000Z';

      const result = await controller.getNotificationsSince(ts, user);

      expect(service.getNotificationsSince).toHaveBeenCalledWith(user.userId, new Date(ts));
      expect(result).toEqual(rows);
    });
  });

  describe('markAsRead', () => {
    it('delegates to service.markAsRead with the notification id and user id', async () => {
      const updated = { id: 'notif-1', readAt: new Date() };
      service.markAsRead.mockResolvedValue(updated);

      const result = await controller.markAsRead('notif-1', user);

      expect(service.markAsRead).toHaveBeenCalledWith('notif-1', user.userId);
      expect(result).toEqual(updated);
    });
  });
});
