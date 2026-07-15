import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/app-config.module';
import { VolunteerApplicationRegistrationController } from './volunteer-application-registration.controller';
import { VolunteerApplicationsController } from './volunteer-applications.controller';
import { VolunteerApplicationsService } from './volunteer-applications.service';

@Module({
  imports: [AppConfigModule],
  controllers: [VolunteerApplicationRegistrationController, VolunteerApplicationsController],
  providers: [VolunteerApplicationsService],
})
export class VolunteerApplicationsModule {}
