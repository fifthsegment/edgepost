import type { D1Database } from '@cloudflare/workers-types';
import type { Subscriber, Campaign, List, Send } from '@edgepost/shared';

export class DatabaseQueries {
  constructor(private db: D1Database) {}

  // Subscribers
  async getSubscriberByEmail(email: string): Promise<Subscriber | null> {
    const result = await this.db.prepare(
      'SELECT * FROM subscribers WHERE email = ? COLLATE NOCASE'
    ).bind(email).first();
    return result ? this.mapSubscriber(result) : null;
  }

  async getSubscriberById(id: string): Promise<Subscriber | null> {
    const result = await this.db.prepare(
      'SELECT * FROM subscribers WHERE id = ?'
    ).bind(id).first();
    return result ? this.mapSubscriber(result) : null;
  }

  async getSubscriberByConfirmationToken(token: string): Promise<Subscriber | null> {
    const result = await this.db.prepare(
      'SELECT * FROM subscribers WHERE confirmation_token = ?'
    ).bind(token).first();
    return result ? this.mapSubscriber(result) : null;
  }

  async createSubscriber(data: {
    id: string;
    email: string;
    status: string;
    confirmationToken?: string;
    confirmationTokenExpiresAt?: string;
    customFields?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    await this.db.prepare(`
      INSERT INTO subscribers (id, email, status, confirmation_token, confirmation_token_expires_at, custom_fields, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(
      data.id,
      data.email,
      data.status,
      data.confirmationToken || null,
      data.confirmationTokenExpiresAt || null,
      data.customFields ? JSON.stringify(data.customFields) : null,
      data.metadata ? JSON.stringify(data.metadata) : null
    ).run();
  }

  async updateSubscriber(id: string, data: Partial<{
    status: string;
    confirmationToken: string | null;
    confirmedAt: string;
    unsubscribedAt: string;
    customFields: Record<string, unknown>;
  }>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.status !== undefined) {
      updates.push('status = ?');
      values.push(data.status);
    }
    if (data.confirmationToken !== undefined) {
      updates.push('confirmation_token = ?');
      values.push(data.confirmationToken);
    }
    if (data.confirmedAt !== undefined) {
      updates.push('confirmed_at = ?');
      values.push(data.confirmedAt);
    }
    if (data.unsubscribedAt !== undefined) {
      updates.push('unsubscribed_at = ?');
      values.push(data.unsubscribedAt);
    }
    if (data.customFields !== undefined) {
      updates.push('custom_fields = ?');
      values.push(JSON.stringify(data.customFields));
    }

    updates.push('updated_at = datetime("now")');
    values.push(id);

    await this.db.prepare(`
      UPDATE subscribers SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  // Lists
  async getDefaultList(): Promise<List | null> {
    const result = await this.db.prepare(
      'SELECT * FROM lists WHERE is_default = 1'
    ).first();
    return result ? this.mapList(result) : null;
  }

  async getListById(id: string): Promise<List | null> {
    const result = await this.db.prepare(
      'SELECT * FROM lists WHERE id = ?'
    ).bind(id).first();
    return result ? this.mapList(result) : null;
  }

  async getAllLists(): Promise<List[]> {
    const results = await this.db.prepare('SELECT * FROM lists ORDER BY name').all();
    return results.results.map(this.mapList);
  }

  async addSubscriberToList(subscriberId: string, listId: string): Promise<void> {
    await this.db.prepare(`
      INSERT OR IGNORE INTO subscriber_lists (subscriber_id, list_id)
      VALUES (?, ?)
    `).bind(subscriberId, listId).run();
  }

  // Campaigns
  async getCampaignById(id: string): Promise<Campaign | null> {
    const result = await this.db.prepare(
      'SELECT * FROM campaigns WHERE id = ?'
    ).bind(id).first();
    return result ? this.mapCampaign(result) : null;
  }

  async getAllCampaigns(status?: string): Promise<Campaign[]> {
    let query = 'SELECT * FROM campaigns';
    const params: string[] = [];
    
    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const stmt = params.length > 0 
      ? this.db.prepare(query).bind(...params)
      : this.db.prepare(query);
    
    const results = await stmt.all();
    return results.results.map(this.mapCampaign);
  }

  async createCampaign(data: {
    id: string;
    title: string;
    subject: string;
    previewText?: string;
    contentHtml: string;
    contentText?: string;
    contentJson?: Record<string, unknown>;
    listIds: string[];
  }): Promise<void> {
    await this.db.prepare(`
      INSERT INTO campaigns (id, title, subject, preview_text, content_html, content_text, content_json, list_ids)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      data.id,
      data.title,
      data.subject,
      data.previewText || null,
      data.contentHtml,
      data.contentText || null,
      data.contentJson ? JSON.stringify(data.contentJson) : null,
      JSON.stringify(data.listIds)
    ).run();
  }

  async updateCampaign(id: string, data: Partial<{
    title: string;
    subject: string;
    previewText: string;
    contentHtml: string;
    contentText: string;
    contentJson: Record<string, unknown>;
    status: string;
    listIds: string[];
    scheduledAt: string;
    sentAt: string;
    totalRecipients: number;
    totalSent: number;
  }>): Promise<void> {
    const updates: string[] = [];
    const values: unknown[] = [];

    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        const dbKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
        updates.push(`${dbKey} = ?`);
        if (key === 'listIds' || key === 'contentJson') {
          values.push(JSON.stringify(value));
        } else {
          values.push(value);
        }
      }
    });

    updates.push('updated_at = datetime("now")');
    values.push(id);

    await this.db.prepare(`
      UPDATE campaigns SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();
  }

  async deleteCampaign(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM campaigns WHERE id = ?').bind(id).run();
  }

  // Sends
  async createSend(data: {
    id: string;
    campaignId: string;
    subscriberId: string;
  }): Promise<void> {
    await this.db.prepare(`
      INSERT INTO sends (id, campaign_id, subscriber_id)
      VALUES (?, ?, ?)
    `).bind(data.id, data.campaignId, data.subscriberId).run();
  }

  async getSendById(id: string): Promise<Send | null> {
    const result = await this.db.prepare(
      'SELECT * FROM sends WHERE id = ?'
    ).bind(id).first();
    return result ? this.mapSend(result) : null;
  }

  async updateSendOpened(id: string): Promise<void> {
    await this.db.prepare(`
      UPDATE sends SET opened_at = datetime('now') WHERE id = ? AND opened_at IS NULL
    `).bind(id).run();
  }

  async updateSendClicked(id: string): Promise<void> {
    await this.db.prepare(`
      UPDATE sends SET clicked_at = datetime('now') WHERE id = ? AND clicked_at IS NULL
    `).bind(id).run();
  }

  // Clicks
  async createClick(data: { id: string; sendId: string; url: string }): Promise<void> {
    await this.db.prepare(`
      INSERT INTO clicks (id, send_id, url)
      VALUES (?, ?, ?)
    `).bind(data.id, data.sendId, data.url).run();
  }

  // Mappers
  private mapSubscriber(row: Record<string, unknown>): Subscriber {
    return {
      id: row.id as string,
      email: row.email as string,
      status: row.status as Subscriber['status'],
      confirmationToken: row.confirmation_token as string | null,
      confirmedAt: row.confirmed_at as string | null,
      unsubscribedAt: row.unsubscribed_at as string | null,
      customFields: row.custom_fields ? JSON.parse(row.custom_fields as string) : null,
      metadata: row.metadata ? JSON.parse(row.metadata as string) : null,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  private mapList(row: Record<string, unknown>): List {
    return {
      id: row.id as string,
      name: row.name as string,
      description: row.description as string | null,
      isDefault: Boolean(row.is_default),
      isPublic: Boolean(row.is_public),
      subscriberCount: row.subscriber_count as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  private mapCampaign(row: Record<string, unknown>): Campaign {
    return {
      id: row.id as string,
      title: row.title as string,
      subject: row.subject as string,
      previewText: row.preview_text as string | null,
      contentHtml: row.content_html as string,
      contentText: row.content_text as string | null,
      contentJson: row.content_json ? JSON.parse(row.content_json as string) : null,
      status: row.status as Campaign['status'],
      listIds: JSON.parse(row.list_ids as string),
      scheduledAt: row.scheduled_at as string | null,
      sentAt: row.sent_at as string | null,
      totalRecipients: row.total_recipients as number,
      totalSent: row.total_sent as number,
      totalOpened: row.total_opened as number,
      totalClicked: row.total_clicked as number,
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  }

  private mapSend(row: Record<string, unknown>): Send {
    return {
      id: row.id as string,
      campaignId: row.campaign_id as string,
      subscriberId: row.subscriber_id as string,
      status: row.status as Send['status'],
      sentAt: row.sent_at as string | null,
      deliveredAt: row.delivered_at as string | null,
      openedAt: row.opened_at as string | null,
      clickedAt: row.clicked_at as string | null,
      bouncedAt: row.bounced_at as string | null,
      errorMessage: row.error_message as string | null,
      createdAt: row.created_at as string,
    };
  }
}
