// src/services/llmProviders/openaiProvider.js
import OpenAI from 'openai';
import { LlmProvider } from './base.js';

export class OpenAiProvider extends LlmProvider {
  constructor(apiKey) {
    super();
    this.client = new OpenAI({ apiKey });
  }

  async pickTemplate({ ctx, within24h, attempt }) {
    // …OpenAI call, then coerce JSON, guardrails…
    return { channel: 'template', templateKey: 'ACR_V1', variables: {} };
  }
}
