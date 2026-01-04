import type { Subscriber, Campaign, List, CampaignStatus, SubscriberStatus } from './db';

// Generic API Response
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: PaginationMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

// Subscribe
export interface SubscribeRequest {
  email: string;
  listIds?: string[];
  customFields?: Record<string, unknown>;
  referrer?: string;
}

export interface SubscribeResponse {
  message: string;
  requiresConfirmation: boolean;
}

// Unsubscribe
export interface UnsubscribeRequest {
  email: string;
  token: string;
  listIds?: string[];
  reason?: string;
}

// Auth
export interface LoginRequest {
  email: string;
}

export interface LoginResponse {
  message: string;
}

export interface VerifyTokenRequest {
  token: string;
}

export interface VerifyTokenResponse {
  user: {
    id: string;
    email: string;
    role: string;
  };
  token: string;
  expiresAt: string;
}

// Campaigns
export interface CreateCampaignRequest {
  title: string;
  subject: string;
  previewText?: string;
  contentHtml: string;
  contentText?: string;
  contentJson?: Record<string, unknown>;
  listIds: string[];
  scheduledAt?: string;
}

export interface UpdateCampaignRequest {
  title?: string;
  subject?: string;
  previewText?: string;
  contentHtml?: string;
  contentText?: string;
  contentJson?: Record<string, unknown>;
  listIds?: string[];
  scheduledAt?: string;
}

export interface CampaignResponse extends Campaign {}

export interface CampaignListResponse {
  campaigns: Campaign[];
}

export interface SendCampaignRequest {
  scheduledAt?: string;
}

export interface SendCampaignResponse {
  message: string;
  totalRecipients: number;
  scheduledAt?: string;
}

// Subscribers
export interface SubscriberListParams {
  page?: number;
  perPage?: number;
  status?: SubscriberStatus;
  listId?: string;
  search?: string;
}

export interface SubscriberListResponse {
  subscribers: Subscriber[];
}

export interface ImportSubscribersRequest {
  subscribers: {
    email: string;
    customFields?: Record<string, unknown>;
  }[];
  listIds?: string[];
  skipConfirmation?: boolean;
}

export interface ImportSubscribersResponse {
  imported: number;
  skipped: number;
  errors: { email: string; error: string }[];
}

// Lists
export interface CreateListRequest {
  id?: string;
  name: string;
  description?: string;
  isDefault?: boolean;
  isPublic?: boolean;
}

export interface UpdateListRequest {
  name?: string;
  description?: string;
  isDefault?: boolean;
  isPublic?: boolean;
}

export interface ListResponse extends List {}

export interface ListsResponse {
  lists: List[];
}

// Analytics
export interface OverviewAnalytics {
  totalSubscribers: number;
  confirmedSubscribers: number;
  unsubscribedCount: number;
  totalCampaigns: number;
  sentCampaigns: number;
  totalSent: number;
  totalOpened: number;
  totalClicked: number;
  openRate: number;
  clickRate: number;
  recentSubscribers: number;
  recentUnsubscribes: number;
}

export interface CampaignAnalytics {
  campaign: Campaign;
  sends: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  topLinks: { url: string; clicks: number }[];
}
