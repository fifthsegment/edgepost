/**
 * Branding configuration for email templates
 */
export interface EmailBranding {
  /** Company/Newsletter name */
  name: string;
  /** Logo URL (optional) */
  logoUrl?: string;
  /** Primary brand color (hex) */
  primaryColor: string;
  /** Text color (hex) */
  textColor: string;
  /** Background color (hex) */
  backgroundColor: string;
  /** Footer text */
  footerText?: string;
  /** Social links */
  socialLinks?: {
    twitter?: string;
    facebook?: string;
    linkedin?: string;
    instagram?: string;
  };
}

/**
 * Default branding for emails
 */
export const defaultBranding: EmailBranding = {
  name: 'EdgePost',
  primaryColor: '#0066cc',
  textColor: '#333333',
  backgroundColor: '#f6f9fc',
  footerText: 'Sent with EdgePost',
};

/**
 * Props for confirmation email
 */
export interface ConfirmationEmailProps {
  /** Subscriber's email */
  email: string;
  /** Confirmation URL */
  confirmUrl: string;
  /** Branding configuration */
  branding?: Partial<EmailBranding>;
}

/**
 * Props for magic link email
 */
export interface MagicLinkEmailProps {
  /** User's email */
  email: string;
  /** Login URL with token */
  loginUrl: string;
  /** Token expiry in minutes */
  expiryMinutes?: number;
  /** Branding configuration */
  branding?: Partial<EmailBranding>;
}

/**
 * Props for campaign email
 */
export interface CampaignEmailProps {
  /** Email subject (for preview) */
  subject: string;
  /** HTML content of the campaign */
  content: string;
  /** Unsubscribe URL */
  unsubscribeUrl: string;
  /** Preferences URL (optional) */
  preferencesUrl?: string;
  /** Branding configuration */
  branding?: Partial<EmailBranding>;
}

/**
 * Props for welcome email
 */
export interface WelcomeEmailProps {
  /** Subscriber's email */
  email: string;
  /** Subscriber's name (optional) */
  name?: string;
  /** Dashboard or website URL */
  websiteUrl: string;
  /** Branding configuration */
  branding?: Partial<EmailBranding>;
}
