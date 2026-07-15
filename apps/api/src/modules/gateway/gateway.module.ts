import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CasesModule } from '../cases/cases.module';
import { EventsGateway } from './events.gateway';
import { RoomService } from './room.service';

@Module({
  imports: [JwtModule.register({}), CasesModule],
  providers: [EventsGateway, RoomService],
})
export class GatewayModule {}
