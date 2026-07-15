import { Controller, Get, Post, Param, Query, NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  async getNotifications(
    @CurrentUser() user: AuthenticatedUser,
    @Query('limit') limit?: string,
  ) {
    const pageSize = limit ? parseInt(limit, 10) : 30;
    return this.notificationsService.getNotifications(user.userId, pageSize);
  }

  @Get('since')
  async getNotificationsSince(
    @Query('ts') timestamp: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!timestamp) {
      throw new NotFoundException();
    }

    const since = new Date(timestamp);
    return this.notificationsService.getNotificationsSince(user.userId, since);
  }

  @Post(':id/read')
  async markAsRead(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAsRead(id, user.userId);
  }
}
