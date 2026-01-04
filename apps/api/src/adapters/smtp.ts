import type { EmailAdapter, EmailMessage, SendResult, BulkSendResult } from './types';

interface SmtpConfig {
  host: string;
  port: number;
  secure?: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export class SmtpAdapter implements EmailAdapter {
  name = 'smtp';
  private config: SmtpConfig;

  constructor(config: SmtpConfig) {
    if (!config.host || !config.auth.user || !config.auth.pass) {
      throw new Error('SMTP configuration is incomplete');
    }
    this.config = config;
  }

  async send(message: EmailMessage): Promise<SendResult> {
    // Note: Cloudflare Workers cannot make direct SMTP connections
    // This adapter assumes an SMTP relay service with HTTP API
    // Common options: MailChannels (free for Workers), SendGrid SMTP relay
    
    // For MailChannels (available free for Cloudflare Workers):
    try {
      const payload = {
        personalizations: [
          {
            to: [{ email: message.to }],
          },
        ],
        from: {
          email: message.from,
          name: message.fromName,
        },
        reply_to: message.replyTo ? { email: message.replyTo } : undefined,
        subject: message.subject,
        content: [
          {
            type: 'text/html',
            value: message.html,
          },
        ],
      };

      if (message.text) {
        payload.content.unshift({
          type: 'text/plain',
          value: message.text,
        });
      }

      // MailChannels send endpoint
      const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 202) {
        return {
          success: true,
          messageId: `mc_${Date.now()}`,
        };
      }

      const errorText = await response.text();
      return {
        success: false,
        error: `MailChannels error: ${response.status} - ${errorText}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async sendBulk(messages: EmailMessage[]): Promise<BulkSendResult> {
    const results: BulkSendResult['results'] = [];
    let sent = 0;
    let failed = 0;

    // Send sequentially with rate limiting
    for (const message of messages) {
      const result = await this.send(message);
      results.push({
        to: message.to,
        ...result,
      });

      if (result.success) {
        sent++;
      } else {
        failed++;
      }

      // Rate limiting
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    return {
      total: messages.length,
      sent,
      failed,
      results,
    };
  }
}
