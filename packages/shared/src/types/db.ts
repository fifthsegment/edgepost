export type SubscriberStatus = 'pending' | 'confirmed' | 'unsubscribed' | 'bounced' | 'complained';
export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'failed';
export type SendStatus = 'pending' | 'sent' | 'delivered' | 'bounced' | 'complained' | 'failed';
export type UserRole = 'admin' | 'editor' | 'viewer';

export interface Subscriber {
  id: string;
  email: string;
  status: SubscriberStatus;
  confirmationToken: string | null;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
  customFields: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface List {
  id: string;
  name: string;
  description: string | null;
  isDefault: boolean;
  isPublic: boolean;
  subscriberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberList {
  subscriberId: string;
  listId: string;
  subscribedAt: string;
}

export interface Campaign {
  id: string;
  title: string;
  subject: string;
  previewText: string | null;
  contentHtml: string;
  contentText: string | null;
  contentJson: Record<string, unknown> | null;
  status: CampaignStatus;
  listIds: string[];
  scheduledAt: string | null;
  sentAt: string | null;
  totalRecipients: number;
  totalSent: number;
  totalOpened: number;
  totalClicked: number;
  createdAt: string;
  updatedAt: string;
}

export interface Send {
  id: string;
  campaignId: string;
  subscriberId: string;
  status: SendStatus;
  sentAt: string | null;
  deliveredAt: string | null;
  openedAt: string | null;
  clickedAt: string | null;
  bouncedAt: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface Click {
  id: string;
  sendId: string;
  url: string;
  clickedAt: string;
}

export interface User {
  id: string;
  email: string;
  role: UserRole;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthToken {
  id: string;
  userId: string;
  token: string;
  type: 'session' | 'api_key' | 'magic_link';
  name: string | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}
