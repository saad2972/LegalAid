import { Module } from '@nestjs/common';
import { AIService } from './ai.service';
import { OpenRouterProvider } from './openrouter-provider';
import { FallbackEngine } from './fallback-engine';
import { ConfigModule } from '../../config/config.module';

@Module({
  imports: [ConfigModule],
  providers: [
    AIService,
    OpenRouterProvider,
    FallbackEngine,
    {
      provide: 'LLMProvider',
      useClass: OpenRouterProvider,
    },
  ],
  exports: [AIService, 'LLMProvider'],
})
export class AIModule {}
