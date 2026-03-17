// src/services/llmProviders/base.js
export class LlmProvider {
  async pickTemplate({ ctx, within24h, attempt }) {
    throw new Error('Not implemented');
  }
}
