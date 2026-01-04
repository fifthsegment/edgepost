import { describe, it, expect } from 'vitest';
import {
  generateId,
  generateToken,
  generateConfirmationToken,
  generateApiKey,
  hashToken,
  generateUnsubscribeToken,
} from '../utils/token';
import {
  formatDate,
  addDays,
  addSeconds,
  isExpired,
  timeAgo,
} from '../utils/date';
import {
  ERROR_CODES,
  HTTP_STATUS,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} from '../constants';

describe('token utilities', () => {
  describe('generateToken', () => {
    it('generates token of specified length', () => {
      const token = generateToken(16);
      expect(token).toHaveLength(16);
    });

    it('generates token with default length 32', () => {
      const token = generateToken();
      expect(token).toHaveLength(32);
    });

    it('generates alphanumeric tokens', () => {
      const token = generateToken(100);
      expect(token).toMatch(/^[A-Za-z0-9]+$/);
    });

    it('generates unique tokens', () => {
      const tokens = new Set(Array.from({ length: 100 }, () => generateToken()));
      expect(tokens.size).toBe(100);
    });
  });

  describe('generateId', () => {
    it('generates 21-character ID', () => {
      const id = generateId();
      expect(id).toHaveLength(21);
    });
  });

  describe('generateConfirmationToken', () => {
    it('generates 48-character token', () => {
      const token = generateConfirmationToken();
      expect(token).toHaveLength(48);
    });
  });

  describe('generateApiKey', () => {
    it('returns key and prefix', () => {
      const { key, prefix } = generateApiKey();
      expect(prefix).toMatch(/^cm_[A-Za-z0-9]{8}$/);
      expect(key).toContain(prefix);
      expect(key).toMatch(/^cm_[A-Za-z0-9]{8}_[A-Za-z0-9]{32}$/);
    });
  });

  describe('hashToken', () => {
    it('returns consistent hash', async () => {
      const hash1 = await hashToken('test-token');
      const hash2 = await hashToken('test-token');
      expect(hash1).toBe(hash2);
    });

    it('returns different hashes for different inputs', async () => {
      const hash1 = await hashToken('token-1');
      const hash2 = await hashToken('token-2');
      expect(hash1).not.toBe(hash2);
    });

    it('returns 64-character hex string (SHA-256)', async () => {
      const hash = await hashToken('test');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]+$/);
    });
  });

  describe('generateUnsubscribeToken', () => {
    it('generates URL-safe token', () => {
      const token = generateUnsubscribeToken('test@example.com', 'secret');
      expect(token).not.toContain('+');
      expect(token).not.toContain('/');
      expect(token).not.toContain('=');
    });
  });
});

describe('date utilities', () => {
  describe('formatDate', () => {
    it('formats date to ISO string', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const formatted = formatDate(date);
      expect(formatted).toContain('2024-01-15');
    });

    it('handles string input', () => {
      const formatted = formatDate('2024-01-15T12:00:00Z');
      expect(formatted).toContain('2024-01-15');
    });
  });

  describe('addDays', () => {
    it('adds days to date', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const result = addDays(date, 5);
      expect(result.getDate()).toBe(20);
    });

    it('handles month rollover', () => {
      const date = new Date('2024-01-30T12:00:00Z');
      const result = addDays(date, 5);
      expect(result.getMonth()).toBe(1);
    });
  });

  describe('addSeconds', () => {
    it('adds seconds to date', () => {
      const date = new Date('2024-01-15T12:00:00Z');
      const result = addSeconds(date, 60);
      expect(result.getMinutes()).toBe(1);
    });
  });

  describe('isExpired', () => {
    it('returns true for past dates', () => {
      const pastDate = new Date(Date.now() - 1000).toISOString();
      expect(isExpired(pastDate)).toBe(true);
    });

    it('returns false for future dates', () => {
      const futureDate = new Date(Date.now() + 10000).toISOString();
      expect(isExpired(futureDate)).toBe(false);
    });

    it('returns false for null', () => {
      expect(isExpired(null)).toBe(false);
    });
  });

  describe('timeAgo', () => {
    it('returns "just now" for recent dates', () => {
      const date = new Date(Date.now() - 10000);
      expect(timeAgo(date)).toBe('just now');
    });

    it('handles string input', () => {
      const date = new Date(Date.now() - 10000).toISOString();
      expect(timeAgo(date)).toBe('just now');
    });
  });
});

describe('constants', () => {
  describe('ERROR_CODES', () => {
    it('has required error codes', () => {
      expect(ERROR_CODES.VALIDATION_ERROR).toBeDefined();
      expect(ERROR_CODES.UNAUTHORIZED).toBeDefined();
      expect(ERROR_CODES.NOT_FOUND).toBeDefined();
    });
  });

  describe('HTTP_STATUS', () => {
    it('has correct status codes', () => {
      expect(HTTP_STATUS.OK).toBe(200);
      expect(HTTP_STATUS.CREATED).toBe(201);
      expect(HTTP_STATUS.BAD_REQUEST).toBe(400);
      expect(HTTP_STATUS.UNAUTHORIZED).toBe(401);
      expect(HTTP_STATUS.NOT_FOUND).toBe(404);
    });
  });

  describe('pagination constants', () => {
    it('has sensible defaults', () => {
      expect(DEFAULT_PAGE_SIZE).toBeGreaterThan(0);
      expect(MAX_PAGE_SIZE).toBeGreaterThanOrEqual(DEFAULT_PAGE_SIZE);
    });
  });
});
