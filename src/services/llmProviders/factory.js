// src/services/llmProviders/factory.js
import { GeminiProvider } from './geminiProvider.js';

export function getLlmProvider() {
  const provider = process.env.LLM_PROVIDER || 'gemini';
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY || // later
    '';

  if (!key) return null;

  switch (provider.toLowerCase()) {
    case 'gemini':
      return new GeminiProvider(key);
    // case "openai": return new OpenAiProvider(key);
    default:
      console.warn(`[LLM] Unknown provider "${provider}", skipping.`);
      return null;
  }
}
