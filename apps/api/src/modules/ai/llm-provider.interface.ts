export interface LLMInput {
  system: string;
  user: string;
  maxTokens: number;
  timeoutMs: number;
}

export interface LLMOutput {
  text: string;
  tokensIn: number;
  tokensOut: number;
  model: string;
}

export interface LLMProvider {
  complete(input: LLMInput): Promise<LLMOutput>;
}
