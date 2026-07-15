import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LLMProvider, LLMInput, LLMOutput } from './llm-provider.interface';

@Injectable()
export class AnthropicProvider implements LLMProvider {
  private logger = new Logger(AnthropicProvider.name);
  private apiKey: string;
  private model: string;

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('GENERAL_AI_API_KEY') || '';
    this.model = configService.get<string>('AI_MODEL') || 'claude-haiku-4-5-20251001';
  }

  async complete(input: LLMInput): Promise<LLMOutput> {
    if (!this.apiKey) {
      throw new Error('GENERAL_AI_API_KEY not configured');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), input.timeoutMs);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: input.maxTokens,
          system: input.system,
          messages: [{ role: 'user', content: input.user }],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = await response.json() as any;
        throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
      }

      const result = await response.json() as any;

      return {
        text: result.content?.[0]?.text || '',
        tokensIn: result.usage?.input_tokens || 0,
        tokensOut: result.usage?.output_tokens || 0,
        model: this.model,
      };
    } catch (error: any) {
      this.logger.error(`LLM call failed: ${error.message}`);
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
