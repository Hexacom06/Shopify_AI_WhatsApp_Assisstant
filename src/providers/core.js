// src/providers/core.js
export class WhatsAppProvider {
  async sendTemplate(_args) {
    throw new Error('sendTemplate not implemented');
  }
  async ping() {
    return true;
  }
  verifyInbound(_req) {
    return true;
  }
  parseInbound(_req) {
    return {
      from: '',
      to: '',
      body: '',
      providerId: '',
      kind: 'MESSAGE',
      meta: {},
    };
  }
}
