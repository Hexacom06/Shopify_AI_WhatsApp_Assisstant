// src/hooks/useChatbot.ts
import { useState, useEffect } from 'react';
import * as api from '../api/client';

export type ChatbotConfig = {
  botName: string;
  language: string;
  tone: string;
  customTone: string;
  welcome: string;
  faqs: { q: string; a: string }[];
  newFaqQ: string;
  newFaqA: string;
  productSync: boolean;
  fallback: string;
  aiEnabled: boolean;
  aiFlags: {
    recommendations: boolean;
    sentimentAware: boolean;
    multilingual: boolean;
    smartFallback: boolean;
  };
  testPhone: string;
};

const defaults: ChatbotConfig = {
  botName: 'Store Bot',
  language: 'en',
  tone: 'friendly',
  customTone: '',
  welcome: 'Hey {{customer_first_name}} 👋\nHow can I help you today?',
  faqs: [
    { q: "What is your return policy?", a: "You can return items within 30 days of delivery." },
  ],
  newFaqQ: '',
  newFaqA: '',
  productSync: true,
  fallback: "Sorry, I didn't catch that. I'll hand this over to a human agent.",
  aiEnabled: false,
  aiFlags: {
    recommendations: true,
    sentimentAware: true,
    multilingual: true,
    smartFallback: true,
  },
  testPhone: '',
};

export function useChatbot() {
  const [config, setConfig] = useState<ChatbotConfig>(defaults);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const data = await api.chatbot.get();
      setConfig({ ...defaults, ...data });
    } catch {
      setConfig(defaults);
    } finally {
      setLoading(false);
    }
  }

  async function save(next: ChatbotConfig) {
    setLoading(true);
    try {
      await api.chatbot.update(next);
      setConfig(next);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return { config, setConfig, save, loading };
}