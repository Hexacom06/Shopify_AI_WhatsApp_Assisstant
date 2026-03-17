// src/api/client.ts
import { ENV } from '../utils/env';
import * as real from './drivers/real';
import * as mock from './drivers/mock';

type Driver = typeof real;

const drivers = {
  real: real as Driver,
  mock: mock as Driver,
} as const;

const which = (import.meta.env.VITE_API_DRIVER || 'real').toLowerCase();
const driver = which === 'mock' ? mock : real;

// Re-export domain methods from selected driver
export const bootstrap = driver.bootstrap;
export const settings = driver.settings;
export const campaigns = driver.campaigns;

export const flows = {
  list: () => driver.flows.list(),
  get: (id: string) => driver.flows.get(id),
  update: (id: string, body: any) => driver.flows.update(id, body),
  enable: (id: string) => driver.flows.enable(id),
  disable: (id: string) => driver.flows.disable(id),
};

export const messages = driver.messages;
export const waButton = driver.waButton;
export const wallet = driver.wallet;
export const ai = driver.ai;
export const chatbot = driver.chatbot;
export const manualMessages = driver.manualMessages;
export const templates = driver.templates;
export const theme = driver.theme;
