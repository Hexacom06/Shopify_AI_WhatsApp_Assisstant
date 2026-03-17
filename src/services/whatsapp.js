import { getProvider } from '../providers/index.js';

export async function sendWhatsApp({ to, template, vars }) {
  const provider = getProvider();
  return provider.sendTemplate({ to, template, vars });
}
