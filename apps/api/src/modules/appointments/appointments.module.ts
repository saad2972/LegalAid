import { Module } from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { AppointmentsController } from './appointments.controller';
import { MeAppointmentsController } from './me-appointments.controller';
import { AvailabilityService } from './availability.service';
import { AvailabilityController } from './availability.controller';
import { CasesModule } from '../cases/cases.module';

@Module({
  imports: [CasesModule],
  controllers: [AppointmentsController, MeAppointmentsController, AvailabilityController],
  providers: [AppointmentsService, AvailabilityService],
  exports: [AppointmentsService, AvailabilityService],
})
export class AppointmentsModule {}
