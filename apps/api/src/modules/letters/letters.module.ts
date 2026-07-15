import { Module } from '@nestjs/common';
import { LettersService } from './letters.service';
import { LettersController } from './letters.controller';
import { CasesModule } from '../cases/cases.module';
import { AIModule } from '../ai/ai.module';

@Module({
  imports: [CasesModule, AIModule],
  controllers: [LettersController],
  providers: [LettersService],
  exports: [LettersService],
})
export class LettersModule {}
