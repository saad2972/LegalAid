import { Injectable } from '@nestjs/common';
import { LLMProvider, LLMInput } from './llm-provider.interface';

export interface FallbackResult {
  aiStatus: 'success' | 'unavailable' | 'low_confidence' | 'timeout';
  fallback: boolean;
  reasonCode?: string;
  data?: any;
}

@Injectable()
export class FallbackEngine {
  async execute(opts: {
    call: () => Promise<any>;
    schema: any;
    confidenceThreshold: number;
    feature: string;
    caseId?: string;
    userId?: string;
  }): Promise<FallbackResult> {
    try {
      const result = await opts.call();

      // Validate against schema
      if (!result || typeof result !== 'object') {
        return {
          aiStatus: 'unavailable',
          fallback: true,
          reasonCode: 'INVALID_RESPONSE',
        };
      }

      // Check confidence threshold
      if (result.confidence !== undefined && result.confidence < opts.confidenceThreshold) {
        return {
          aiStatus: 'low_confidence',
          fallback: true,
          reasonCode: 'BELOW_THRESHOLD',
          data: result,
        };
      }

      return {
        aiStatus: 'success',
        fallback: false,
        data: result,
      };
    } catch (error: any) {
      const message = error?.message || String(error);

      if (message.includes('timeout') || message.includes('AbortError')) {
        return {
          aiStatus: 'unavailable',
          fallback: true,
          reasonCode: 'TIMEOUT',
        };
      }

      if (message.includes('429') || message.includes('rate limit')) {
        return {
          aiStatus: 'unavailable',
          fallback: true,
          reasonCode: 'RATE_LIMITED',
        };
      }

      return {
        aiStatus: 'unavailable',
        fallback: true,
        reasonCode: 'API_ERROR',
      };
    }
  }
}
