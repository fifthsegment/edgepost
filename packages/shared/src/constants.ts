export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

export const CONFIRMATION_TOKEN_EXPIRY_HOURS = 48;
export const MAGIC_LINK_EXPIRY_MINUTES = 15;
export const SESSION_DURATION_SECONDS = 604800; // 7 days
export const API_KEY_PREFIX = 'cm_';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SUBSCRIBER_STATUSES = ['pending', 'confirmed', 'unsubscribed', 'bounced', 'complained'] as const;
export const CAMPAIGN_STATUSES = ['draft', 'scheduled', 'sending', 'sent', 'failed'] as const;
export const SEND_STATUSES = ['pending', 'sent', 'delivered', 'bounced', 'complained', 'failed'] as const;
export const USER_ROLES = ['admin', 'editor', 'viewer'] as const;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  CAMPAIGN_ALREADY_SENT: 'CAMPAIGN_ALREADY_SENT',
  LIST_NOT_FOUND: 'LIST_NOT_FOUND',
  SUBSCRIBER_NOT_FOUND: 'SUBSCRIBER_NOT_FOUND',
} as const;
