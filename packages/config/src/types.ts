export interface CloudMailConfig {
  site: SiteConfig;
  email: EmailConfig;
  features?: FeaturesConfig;
  branding?: BrandingConfig;
  lists?: ListConfig[];
  customFields?: CustomFieldConfig[];
  auth?: AuthConfig;
  limits?: LimitsConfig;
}

export interface SiteConfig {
  name: string;
  url: string;
  fromEmail: string;
  fromName: string;
  replyToEmail?: string;
  description?: string;
}

export interface EmailConfig {
  provider: 'resend' | 'smtp';
  resend?: ResendConfig;
  smtp?: SmtpConfig;
  batchSize?: number;
  rateLimit?: number;
}

export interface ResendConfig {
  apiKey: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure?: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface FeaturesConfig {
  doubleOptIn?: boolean;
  trackOpens?: boolean;
  trackClicks?: boolean;
  allowArchive?: boolean;
  rssFeed?: boolean;
}

export interface BrandingConfig {
  primaryColor?: string;
  accentColor?: string;
  logoUrl?: string;
  faviconUrl?: string;
  socialLinks?: SocialLinks;
}

export interface SocialLinks {
  twitter?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  github?: string;
  youtube?: string;
}

export interface ListConfig {
  id: string;
  name: string;
  description?: string;
  isDefault?: boolean;
  isPublic?: boolean;
}

export interface CustomFieldConfig {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  required?: boolean;
  options?: string[];
}

export interface AuthConfig {
  adminEmails: string[];
  sessionDuration?: number;
  apiKeyEnabled?: boolean;
}

export interface LimitsConfig {
  maxSubscribers?: number;
  maxCampaignsPerDay?: number;
  maxListsPerSubscriber?: number;
}

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
