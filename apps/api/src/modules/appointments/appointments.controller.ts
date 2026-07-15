import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CasesService } from '../cases/cases.service';

@Controller('cases/:caseId/appointments')
export class AppointmentsController {
  constructor(
    private appointmentsService: AppointmentsService,
    private casesService: CasesService,
  ) {}

  @Post()
  async createAppointment(
    @Param('caseId') caseId: string,
    @Body() dto: CreateAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    // Verify user can access this case
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    return this.appointmentsService.createAppointment(caseId, user.userId, dto);
  }

  @Get()
  async getAppointments(
    @Param('caseId') caseId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    return this.appointmentsService.getAppointmentsForCase(caseId);
  }

  @Patch(':appointmentId')
  async updateAppointment(
    @Param('caseId') caseId: string,
    @Param('appointmentId') appointmentId: string,
    @Body() dto: UpdateAppointmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const appointment = await this.appointmentsService.getAppointmentById(appointmentId);
    if (!appointment || appointment.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.appointmentsService.updateAppointment(appointmentId, dto);
  }

  @Delete(':appointmentId')
  async cancelAppointment(
    @Param('caseId') caseId: string,
    @Param('appointmentId') appointmentId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.casesService.getCaseInScopeOrThrow(user, caseId);

    const appointment = await this.appointmentsService.getAppointmentById(appointmentId);
    if (!appointment || appointment.caseId !== caseId) {
      throw new NotFoundException();
    }

    return this.appointmentsService.cancelAppointment(appointmentId);
  }
}
