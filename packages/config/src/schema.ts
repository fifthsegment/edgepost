import { z } from 'zod';

export const siteConfigSchema = z.object({
  name: z.string().min(1, 'Site name is required'),
  url: z.string().url('Must be a valid URL'),
  fromEmail: z.string().email('Must be a valid email'),
  fromName: z.string().min(1, 'From name is required'),
  replyToEmail: z.string().email().optional(),
  description: z.string().optional(),
});

export const resendConfigSchema = z.object({
  apiKey: z.string().min(1, 'Resend API key is required'),
});

export const smtpConfigSchema = z.object({
  host: z.string().min(1, 'SMTP host is required'),
  port: z.number().int().positive(),
  secure: z.boolean().optional().default(true),
  auth: z.object({
    user: z.string().min(1, 'SMTP user is required'),
    pass: z.string().min(1, 'SMTP password is required'),
  }),
});

export const emailConfigSchema = z.object({
  provider: z.enum(['resend', 'smtp']),
  resend: resendConfigSchema.optional(),
  smtp: smtpConfigSchema.optional(),
  batchSize: z.number().int().positive().optional().default(100),
  rateLimit: z.number().int().positive().optional().default(10),
}).refine(
  (data) => {
    if (data.provider === 'resend' && !data.resend) {
      return false;
    }
    if (data.provider === 'smtp' && !data.smtp) {
      return false;
    }
    return true;
  },
  { message: 'Email provider config must match selected provider' }
);

export const featuresConfigSchema = z.object({
  doubleOptIn: z.boolean().optional().default(true),
  trackOpens: z.boolean().optional().default(true),
  trackClicks: z.boolean().optional().default(true),
  allowArchive: z.boolean().optional().default(true),
  rssFeed: z.boolean().optional().default(false),
}).optional();

export const socialLinksSchema = z.object({
  twitter: z.string().url().optional(),
  facebook: z.string().url().optional(),
  instagram: z.string().url().optional(),
  linkedin: z.string().url().optional(),
  github: z.string().url().optional(),
  youtube: z.string().url().optional(),
}).optional();

export const brandingConfigSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color').optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color').optional(),
  logoUrl: z.string().optional(),
  faviconUrl: z.string().optional(),
  socialLinks: socialLinksSchema,
}).optional();

export const listConfigSchema = z.object({
  id: z.string().min(1).regex(/^[a-z0-9-]+$/, 'List ID must be lowercase alphanumeric with dashes'),
  name: z.string().min(1),
  description: z.string().optional(),
  isDefault: z.boolean().optional().default(false),
  isPublic: z.boolean().optional().default(true),
});

export const customFieldConfigSchema = z.object({
  id: z.string().min(1).regex(/^[a-z0-9_]+$/, 'Field ID must be lowercase alphanumeric with underscores'),
  name: z.string().min(1),
  type: z.enum(['text', 'number', 'date', 'boolean', 'select']),
  required: z.boolean().optional().default(false),
  options: z.array(z.string()).optional(),
}).refine(
  (data) => {
    if (data.type === 'select' && (!data.options || data.options.length === 0)) {
      return false;
    }
    return true;
  },
  { message: 'Select fields must have options' }
);

export const authConfigSchema = z.object({
  adminEmails: z.array(z.string().email()).min(1, 'At least one admin email is required'),
  sessionDuration: z.number().int().positive().optional().default(604800), // 7 days in seconds
  apiKeyEnabled: z.boolean().optional().default(true),
}).optional();

export const limitsConfigSchema = z.object({
  maxSubscribers: z.number().int().positive().optional(),
  maxCampaignsPerDay: z.number().int().positive().optional().default(10),
  maxListsPerSubscriber: z.number().int().positive().optional().default(10),
}).optional();

export const cloudMailConfigSchema = z.object({
  site: siteConfigSchema,
  email: emailConfigSchema,
  features: featuresConfigSchema,
  branding: brandingConfigSchema,
  lists: z.array(listConfigSchema).optional(),
  customFields: z.array(customFieldConfigSchema).optional(),
  auth: authConfigSchema,
  limits: limitsConfigSchema,
});

export type CloudMailConfigInput = z.input<typeof cloudMailConfigSchema>;
export type CloudMailConfigOutput = z.output<typeof cloudMailConfigSchema>;
