import type { EmailAdapter, EmailMessage, SendResult, BulkSendResult } from './types';

interface ResendEmailPayload {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text?: string;
  reply_to?: string;
  headers?: Record<string, string>;
  tags?: { name: string; value: string }[];
}

interface ResendResponse {
  id?: string;
  error?: {
    message: string;
    name: string;
  };
}

export class ResendAdapter implements EmailAdapter {
  name = 'resend';
  private apiKey: string;
  private baseUrl = 'https://api.resend.com';

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Resend API key is required');
    }
    this.apiKey = apiKey;
  }

  async send(message: EmailMessage): Promise<SendResult> {
    try {
      const payload: ResendEmailPayload = {
        from: message.fromName 
          ? `${message.fromName} <${message.from}>`
          : message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
      };

      if (message.text) {
        payload.text = message.text;
      }

      if (message.replyTo) {
        payload.reply_to = message.replyTo;
      }

      if (message.headers) {
        payload.headers = message.headers;
      }

      if (message.tags) {
        payload.tags = message.tags.map((tag) => ({
          name: 'category',
          value: tag,
        }));
      }

      const response = await fetch(`${this.baseUrl}/emails`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: ResendResponse = await response.json();

      if (!response.ok || data.error) {
        return {
          success: false,
          error: data.error?.message || `HTTP ${response.status}`,
        };
      }

      return {
        success: true,
        messageId: data.id,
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

    // Resend supports batch API, but for simplicity we'll send individually
    // with concurrency control
    const batchSize = 10;
    
    for (let i = 0; i < messages.length; i += batchSize) {
      const batch = messages.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (message) => {
          const result = await this.send(message);
          return {
            to: message.to,
            ...result,
          };
        })
      );

      for (const result of batchResults) {
        results.push(result);
        if (result.success) {
          sent++;
        } else {
          failed++;
        }
      }

      // Rate limiting: wait between batches
      if (i + batchSize < messages.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }

    return {
      total: messages.length,
      sent,
      failed,
      results,
    };
  }
}
