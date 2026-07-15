import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LLMProvider, LLMInput, LLMOutput } from './llm-provider.interface';

@Injectable()
export class OpenRouterProvider implements LLMProvider {
  private logger = new Logger(OpenRouterProvider.name);
  private apiKey: string;
  private model: string;

  constructor(configService: ConfigService) {
    this.apiKey = configService.get<string>('GENERAL_AI_API_KEY') || '';
    // OpenRouter model ids are namespaced (e.g. "anthropic/claude-haiku-4.5"),
    // unlike Anthropic's native "claude-haiku-4-5-20251001" — see AI_MODEL in .env.
    this.model = configService.get<string>('AI_MODEL') || 'anthropic/claude-haiku-4.5';
  }

  async complete(input: LLMInput): Promise<LLMOutput> {
    if (!this.apiKey) {
      throw new Error('GENERAL_AI_API_KEY not configured');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), input.timeoutMs);

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: input.maxTokens,
          messages: [
            { role: 'system', content: input.system },
            { role: 'user', content: input.user },
          ],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const error = (await response.json()) as any;
        throw new Error(`OpenRouter API error: ${error.error?.message || response.statusText}`);
      }

      const result = (await response.json()) as any;

      return {
        text: result.choices?.[0]?.message?.content || '',
        tokensIn: result.usage?.prompt_tokens || 0,
        tokensOut: result.usage?.completion_tokens || 0,
        model: result.model || this.model,
      };
    } catch (error: any) {
      this.logger.error(`LLM call failed: ${error.message}`);
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
