import { Module } from '@nestjs/common';
import { CasesModule } from '../cases/cases.module';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';

@Module({
  // CasesModule is a domain module, not the events/gateway layer, so importing
  // it here to call CasesService.transition() is fine — the binding rule
  // (architecture §5.1) only forbids domain modules importing EventsGateway/
  // NotificationsModule/MailModule directly.
  imports: [CasesModule],
  controllers: [MessagesController],
  providers: [MessagesService],
})
export class MessagesModule {}
