import { Module } from '@nestjs/common';
import { AppConfigController } from './app-config.controller';
import { CitiesService } from './cities.service';

@Module({
  controllers: [AppConfigController],
  providers: [CitiesService],
  exports: [CitiesService],
})
export class AppConfigModule {}
