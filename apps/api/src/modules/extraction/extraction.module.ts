import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { ExtractionService } from './extraction.service';

@Module({
  imports: [StorageModule],
  providers: [ExtractionService],
  exports: [ExtractionService],
})
export class ExtractionModule {}
