import type { EmailAdapter } from './types';
import { ResendAdapter } from './resend';
import { SmtpAdapter } from './smtp';

export * from './types';
export { ResendAdapter } from './resend';
export { SmtpAdapter } from './smtp';

export interface AdapterConfig {
  provider: 'resend' | 'smtp';
  resend?: {
    apiKey: string;
  };
  smtp?: {
    host: string;
    port: number;
    secure?: boolean;
    auth: {
      user: string;
      pass: string;
    };
  };
}

export function createEmailAdapter(config: AdapterConfig): EmailAdapter {
  switch (config.provider) {
    case 'resend':
      if (!config.resend?.apiKey) {
        throw new Error('Resend API key is required');
      }
      return new ResendAdapter(config.resend.apiKey);

    case 'smtp':
      if (!config.smtp) {
        throw new Error('SMTP configuration is required');
      }
      return new SmtpAdapter(config.smtp);

    default:
      throw new Error(`Unknown email provider: ${config.provider}`);
  }
}
