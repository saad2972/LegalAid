import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { VolunteerApplicationsModule } from './modules/volunteer-applications/volunteer-applications.module';
import { CasesModule } from './modules/cases/cases.module';
import { MessagesModule } from './modules/messages/messages.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { GatewayModule } from './modules/gateway/gateway.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { LettersModule } from './modules/letters/letters.module';
import { AIModule } from './modules/ai/ai.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditModule } from './modules/audit/audit.module';
import { AppConfigModule } from './modules/config/app-config.module';

@Module({
  imports: [
    ConfigModule,
    AppConfigModule,
    // Global so any domain module can just inject EventEmitter2 and emit typed
    // events (architecture §5.4) without importing this module again.
    EventEmitterModule.forRoot(),
    AuditModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    UsersModule,
    VolunteerApplicationsModule,
    CasesModule,
    MessagesModule,
    DocumentsModule,
    GatewayModule,
    AppointmentsModule,
    LettersModule,
    AIModule,
    NotificationsModule,
    ReportsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
