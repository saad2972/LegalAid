import { Inject, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LLMProvider } from './llm-provider.interface';
import { FallbackEngine } from './fallback-engine';
import { EventEmitter2 } from '@nestjs/event-emitter';

// Chat models routinely wrap JSON replies in a ```json ... ``` fence (or add
// leading/trailing prose) despite "Return JSON only" instructions — strip
// that before parsing instead of letting a well-formed response be treated
// as a parse failure and silently discarded as "unavailable".
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  const jsonSlice = start !== -1 && end !== -1 ? candidate.slice(start, end + 1) : candidate;
  return JSON.parse(jsonSlice);
}

@Injectable()
export class AIService {
  private logger = new Logger(AIService.name);

  constructor(
    @Inject('LLMProvider') private llmProvider: LLMProvider,
    private fallbackEngine: FallbackEngine,
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async classifyQuery(
    queryText: string,
    caseId: string,
    userId: string,
  ): Promise<{
    aiStatus: string;
    fallback: boolean;
    domain?: string;
    urgency?: string;
    rationale?: string;
    confidence?: number;
    title?: string;
  }> {
    const system = `You are a legal triage assistant. Classify the user's query into a legal domain.
Return JSON only with fields: domain (family|tenancy|employment|immigration|other), urgency (low|medium|high), rationale (one sentence), confidence (0-1), title (a short, neutral case title of 2-4 words, e.g. "Child Custody Dispute").`;

    const user = `Classify this legal query: ${queryText}`;

    const result = await this.fallbackEngine.execute({
      call: () => this.llmProvider.complete({ system, user, maxTokens: 256, timeoutMs: 15000 }),
      schema: 'classification',
      confidenceThreshold: 0.6,
      feature: 'classify_query',
      caseId,
      userId,
    });

    // Log to AIInteractionLog
    try {
      const text = result.data?.text || '';
      const parsed: any = text ? extractJson(text) : {};

      await this.prisma.aIInteractionLog.create({
        data: {
          userId,
          caseId,
          feature: 'classify_query',
          status: result.fallback ? 'fallback' : 'success',
          reasonCode: result.reasonCode,
          promptBody: user,
          responseBody: text,
          model: result.data?.model || 'unknown',
        },
      });

      if (result.fallback) {
        this.eventEmitter.emit('ai.fallback', {
          caseId,
          userId,
          feature: 'classify_query',
          reasonCode: result.reasonCode,
        });
      }

      return {
        aiStatus: result.aiStatus,
        fallback: result.fallback,
        domain: parsed.domain,
        urgency: parsed.urgency,
        rationale: parsed.rationale,
        confidence: parsed.confidence,
        title: typeof parsed.title === 'string' ? parsed.title.trim() : undefined,
      };
    } catch (error) {
      this.logger.error(`Failed to parse classification: ${error}`);
      return {
        aiStatus: 'unavailable',
        fallback: true,
      };
    }
  }

  async summariseDocument(
    documentText: string,
    caseId: string,
    userId: string,
  ): Promise<{
    aiStatus: string;
    fallback: boolean;
    summaryBullets?: string[];
    deadlines?: Array<{ date: string; description: string }>;
    urgentActionRequired?: boolean;
    confidence?: number;
  }> {
    const system = `You are a legal document summariser. Extract key information.
Return JSON only with: summaryBullets (array ≤3), deadlines (array with date/description), urgentActionRequired (bool), confidence (0-1).`;

    const user = `Summarise this legal document: ${documentText.substring(0, 2000)}`;

    const result = await this.fallbackEngine.execute({
      call: () => this.llmProvider.complete({ system, user, maxTokens: 512, timeoutMs: 30000 }),
      schema: 'summary',
      confidenceThreshold: 0.5,
      feature: 'summarise_document',
      caseId,
      userId,
    });

    try {
      const text = result.data?.text || '';
      const parsed: any = text ? extractJson(text) : {};

      await this.prisma.aIInteractionLog.create({
        data: {
          userId,
          caseId,
          feature: 'summarise_document',
          status: result.fallback ? 'fallback' : 'success',
          reasonCode: result.reasonCode,
          promptBody: user,
          responseBody: text,
          model: result.data?.model || 'unknown',
        },
      });

      if (result.fallback) {
        this.eventEmitter.emit('ai.fallback', {
          caseId,
          userId,
          feature: 'summarise_document',
          reasonCode: result.reasonCode,
        });
      }

      return {
        aiStatus: result.aiStatus,
        fallback: result.fallback,
        summaryBullets: parsed.summaryBullets || [],
        deadlines: parsed.deadlines || [],
        urgentActionRequired: parsed.urgentActionRequired || false,
        confidence: parsed.confidence,
      };
    } catch (error) {
      this.logger.error(`Failed to parse summary: ${error}`);
      return {
        aiStatus: 'unavailable',
        fallback: true,
      };
    }
  }

  async draftLetter(
    volunteerNotes: string,
    caseDomain: string,
    citizenConcern: string,
    caseId: string,
    userId: string,
  ): Promise<{
    aiStatus: string;
    fallback: boolean;
    salutation?: string;
    issueSummary?: string;
    legalContext?: string;
    recommendedActions?: string[];
    closing?: string;
  }> {
    const system = `You are drafting a formal advisory letter for a legal-aid client.
Return JSON with: salutation, issueSummary, legalContext, recommendedActions (array), closing.
Do NOT generate a disclaimer — that is added server-side.`;

    const user = `Draft a letter for a ${caseDomain} case. Citizen concern: ${citizenConcern}. Volunteer notes: ${volunteerNotes}`;

    const result = await this.fallbackEngine.execute({
      call: () => this.llmProvider.complete({ system, user, maxTokens: 1024, timeoutMs: 30000 }),
      schema: 'letter',
      confidenceThreshold: 0,
      feature: 'draft_letter',
      caseId,
      userId,
    });

    try {
      const text = result.data?.text || '';
      const parsed: any = text ? extractJson(text) : {};

      await this.prisma.aIInteractionLog.create({
        data: {
          userId,
          caseId,
          feature: 'draft_letter',
          status: result.fallback ? 'fallback' : 'success',
          reasonCode: result.reasonCode,
          promptBody: user,
          responseBody: text,
          model: result.data?.model || 'unknown',
        },
      });

      if (result.fallback) {
        this.eventEmitter.emit('ai.fallback', {
          caseId,
          userId,
          feature: 'draft_letter',
          reasonCode: result.reasonCode,
        });
      }

      return {
        aiStatus: result.aiStatus,
        fallback: result.fallback,
        salutation: parsed.salutation || '',
        issueSummary: parsed.issueSummary || '',
        legalContext: parsed.legalContext || '',
        recommendedActions: parsed.recommendedActions || [],
        closing: parsed.closing || '',
      };
    } catch (error) {
      this.logger.error(`Failed to parse letter draft: ${error}`);
      return {
        aiStatus: 'unavailable',
        fallback: true,
      };
    }
  }
}
