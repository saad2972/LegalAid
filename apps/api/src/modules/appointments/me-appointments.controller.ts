import { Controller, Get } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { AppointmentsService } from './appointments.service';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@Controller('appointments/me')
export class MeAppointmentsController {
  constructor(private appointmentsService: AppointmentsService) {}

  @Get()
  async getMyUpcomingAppointments(@CurrentUser() user: AuthenticatedUser) {
    if (user.role === UserRole.volunteer) {
      return this.appointmentsService.getUpcomingVolunteerAppointments(user.userId);
    }
    return this.appointmentsService.getUpcomingCitizenAppointments(user.userId);
  }
}
