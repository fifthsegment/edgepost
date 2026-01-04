import type { D1Database, KVNamespace, R2Bucket, Queue } from '@cloudflare/workers-types';

export interface Env {
  DB: D1Database;
  KV?: KVNamespace;
  R2?: R2Bucket;
  EMAIL_QUEUE?: Queue;
  ENVIRONMENT: string;
  RESEND_API_KEY?: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  JWT_SECRET?: string;
  SITE_URL?: string;
  FROM_EMAIL?: string;
  FROM_NAME?: string;
  PRIMARY_COLOR?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'editor' | 'viewer';
}

export interface Variables {
  user?: AuthUser;
}
