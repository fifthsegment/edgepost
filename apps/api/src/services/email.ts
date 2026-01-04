import type { EmailAdapter, EmailMessage, SendResult, BulkSendResult } from '../adapters';
import { createEmailAdapter } from '../adapters';
import type { Env } from '../types';
import {
  renderConfirmationEmail,
  renderMagicLinkEmail,
  renderCampaignEmail,
  renderWelcomeEmail,
  type EmailBranding,
} from '@edgepost/email-templates';

export class EmailService {
  private adapter: EmailAdapter;
  private fromEmail: string;
  private fromName: string;
  private siteUrl: string;
  private branding: Partial<EmailBranding>;

  constructor(env: Env) {
    this.fromEmail = env.FROM_EMAIL || 'newsletter@example.com';
    this.fromName = env.FROM_NAME || 'Newsletter';
    this.siteUrl = env.SITE_URL || 'http://localhost:5173';
    this.branding = {
      name: this.fromName,
      primaryColor: env.PRIMARY_COLOR || '#0066cc',
    };

    if (env.RESEND_API_KEY) {
      this.adapter = createEmailAdapter({
        provider: 'resend',
        resend: { apiKey: env.RESEND_API_KEY },
      });
    } else if (env.SMTP_HOST) {
      this.adapter = createEmailAdapter({
        provider: 'smtp',
        smtp: {
          host: env.SMTP_HOST,
          port: parseInt(env.SMTP_PORT || '587', 10),
          auth: {
            user: env.SMTP_USER || '',
            pass: env.SMTP_PASS || '',
          },
        },
      });
    } else {
      throw new Error('No email provider configured. Set RESEND_API_KEY or SMTP_* variables.');
    }
  }

  async sendConfirmationEmail(
    to: string,
    confirmationToken: string
  ): Promise<SendResult> {
    const confirmUrl = `${this.siteUrl}/confirm/${confirmationToken}`;
    const { html, text } = await renderConfirmationEmail({
      email: to,
      confirmUrl,
      branding: this.branding,
    });

    return this.adapter.send({
      to,
      from: this.fromEmail,
      fromName: this.fromName,
      subject: 'Confirm your subscription',
      html,
      text,
      tags: ['confirmation'],
    });
  }

  async sendMagicLinkEmail(to: string, token: string): Promise<SendResult> {
    const loginUrl = `${this.siteUrl}/auth/verify?token=${token}`;
    const { html, text } = await renderMagicLinkEmail({
      email: to,
      loginUrl,
      expiryMinutes: 15,
      branding: this.branding,
    });

    return this.adapter.send({
      to,
      from: this.fromEmail,
      fromName: this.fromName,
      subject: 'Your login link',
      html,
      text,
      tags: ['auth', 'magic-link'],
    });
  }

  async sendWelcomeEmail(to: string, name?: string): Promise<SendResult> {
    const { html, text } = await renderWelcomeEmail({
      email: to,
      name,
      websiteUrl: this.siteUrl,
      branding: this.branding,
    });

    return this.adapter.send({
      to,
      from: this.fromEmail,
      fromName: this.fromName,
      subject: `Welcome to ${this.fromName}!`,
      html,
      text,
      tags: ['welcome'],
    });
  }

  async sendCampaign(
    recipients: { email: string; sendId: string }[],
    subject: string,
    html: string,
    text?: string
  ): Promise<BulkSendResult> {
    const messages: EmailMessage[] = await Promise.all(
      recipients.map(async ({ email, sendId }) => {
        const trackingPixel = `<img src="${this.siteUrl}/t/o/${sendId}" width="1" height="1" style="display:none" />`;
        const htmlWithTracking = html.replace('</body>', `${trackingPixel}</body>`);

        const htmlWithLinks = htmlWithTracking.replace(
          /href="(https?:\/\/[^"]+)"/g,
          (match, url) => {
            const trackUrl = `${this.siteUrl}/t/c/${sendId}?url=${encodeURIComponent(url)}`;
            return `href="${trackUrl}"`;
          }
        );

        const unsubscribeUrl = `${this.siteUrl}/unsubscribe?email=${encodeURIComponent(email)}`;
        const preferencesUrl = `${this.siteUrl}/preferences?email=${encodeURIComponent(email)}`;

        const { html: renderedHtml, text: renderedText } = await renderCampaignEmail({
          subject,
          content: htmlWithLinks,
          unsubscribeUrl,
          preferencesUrl,
          branding: this.branding,
        });

        return {
          to: email,
          from: this.fromEmail,
          fromName: this.fromName,
          subject,
          html: renderedHtml,
          text: text || renderedText,
          tags: ['campaign'],
        };
      })
    );

    return this.adapter.sendBulk(messages);
  }
}
