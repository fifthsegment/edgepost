import { describe, it, expect } from 'vitest';
import { loadConfig, validateConfig } from '../loader';
import { cloudMailConfigSchema } from '../schema';
import { defineConfig } from '../define-config';

const validConfig = {
  site: {
    name: 'Test Newsletter',
    url: 'https://example.com',
    fromEmail: 'hello@example.com',
    fromName: 'Test Sender',
  },
  email: {
    provider: 'resend' as const,
    resend: {
      apiKey: 're_test_123456789',
    },
  },
  auth: {
    adminEmails: ['admin@example.com'],
  },
};

describe('loadConfig', () => {
  it('returns success for valid config', () => {
    const result = loadConfig(validConfig);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.config.site.name).toBe('Test Newsletter');
    }
  });

  it('applies default values', () => {
    const result = loadConfig(validConfig);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.config.email.batchSize).toBe(100);
      expect(result.config.email.rateLimit).toBe(10);
    }
  });

  it('returns errors for missing required fields', () => {
    const result = loadConfig({
      site: { name: 'Test' },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });

  it('returns error for invalid email', () => {
    const result = loadConfig({
      ...validConfig,
      site: { ...validConfig.site, fromEmail: 'invalid-email' },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes('email'))).toBe(true);
    }
  });

  it('returns error for invalid URL', () => {
    const result = loadConfig({
      ...validConfig,
      site: { ...validConfig.site, url: 'not-a-url' },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.some((e) => e.includes('url') || e.includes('URL'))).toBe(true);
    }
  });
});

describe('validateConfig', () => {
  it('returns parsed config for valid input', () => {
    const config = validateConfig(validConfig);
    expect(config.site.name).toBe('Test Newsletter');
  });

  it('throws for invalid config', () => {
    expect(() => validateConfig({ site: {} })).toThrow();
  });
});

describe('cloudMailConfigSchema', () => {
  it('validates email provider matches config', () => {
    const result = cloudMailConfigSchema.safeParse({
      ...validConfig,
      email: {
        provider: 'smtp',
        resend: { apiKey: 'test' },
      },
    });
    expect(result.success).toBe(false);
  });

  it('requires smtp config when provider is smtp', () => {
    const smtpConfig = {
      ...validConfig,
      email: {
        provider: 'smtp' as const,
        smtp: {
          host: 'smtp.example.com',
          port: 587,
          auth: {
            user: 'user@example.com',
            pass: 'password123',
          },
        },
      },
    };
    const result = cloudMailConfigSchema.safeParse(smtpConfig);
    expect(result.success).toBe(true);
  });

  it('validates list ID format', () => {
    const withList = {
      ...validConfig,
      lists: [{ id: 'Invalid ID!', name: 'Test' }],
    };
    const result = cloudMailConfigSchema.safeParse(withList);
    expect(result.success).toBe(false);
  });

  it('accepts valid list ID', () => {
    const withList = {
      ...validConfig,
      lists: [{ id: 'my-valid-list', name: 'Test List' }],
    };
    const result = cloudMailConfigSchema.safeParse(withList);
    expect(result.success).toBe(true);
  });

  it('validates hex color format', () => {
    const withBranding = {
      ...validConfig,
      branding: { primaryColor: 'red' },
    };
    const result = cloudMailConfigSchema.safeParse(withBranding);
    expect(result.success).toBe(false);
  });

  it('accepts valid hex color', () => {
    const withBranding = {
      ...validConfig,
      branding: { primaryColor: '#FF5500' },
    };
    const result = cloudMailConfigSchema.safeParse(withBranding);
    expect(result.success).toBe(true);
  });

  it('requires options for select custom fields', () => {
    const withField = {
      ...validConfig,
      customFields: [{ id: 'country', name: 'Country', type: 'select' as const }],
    };
    const result = cloudMailConfigSchema.safeParse(withField);
    expect(result.success).toBe(false);
  });

  it('accepts select field with options', () => {
    const withField = {
      ...validConfig,
      customFields: [
        { id: 'country', name: 'Country', type: 'select' as const, options: ['US', 'UK', 'CA'] },
      ],
    };
    const result = cloudMailConfigSchema.safeParse(withField);
    expect(result.success).toBe(true);
  });
});

describe('defineConfig', () => {
  it('returns the config unchanged', () => {
    const config = defineConfig(validConfig);
    expect(config).toEqual(validConfig);
  });
});
