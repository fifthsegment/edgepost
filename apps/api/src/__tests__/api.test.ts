import { describe, it, expect, beforeEach, vi } from 'vitest';
import app from '../index';

// Mock D1 Database
const createMockDB = () => {
  const mockPrepare = vi.fn().mockReturnValue({
    bind: vi.fn().mockReturnThis(),
    first: vi.fn().mockResolvedValue(null),
    all: vi.fn().mockResolvedValue({ results: [] }),
    run: vi.fn().mockResolvedValue({ success: true }),
  });

  return {
    prepare: mockPrepare,
    exec: vi.fn().mockResolvedValue({ success: true }),
    batch: vi.fn().mockResolvedValue([]),
    dump: vi.fn().mockResolvedValue(new ArrayBuffer(0)),
  };
};

// Mock execution context
const createMockExecutionCtx = () => ({
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
});

// Create test environment
const createEnv = (overrides = {}) => ({
  DB: createMockDB(),
  ENVIRONMENT: 'test',
  SITE_URL: 'http://localhost:5173',
  FROM_EMAIL: 'test@example.com',
  FROM_NAME: 'Test Newsletter',
  ...overrides,
});

describe('API Health Check', () => {
  it('should return healthy status', async () => {
    const env = createEnv();
    const res = await app.request('/health', {}, env);
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeDefined();
  });
});

describe('Public Routes', () => {
  describe('POST /subscribe', () => {
    it('should create a new subscriber', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue(null); // No existing subscriber
      
      const env = createEnv({ DB: mockDB });
      const ctx = createMockExecutionCtx();
      
      const res = await app.request(
        '/subscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@example.com' }),
        },
        env,
        ctx
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.requiresConfirmation).toBe(true);
    });

    it('should reject invalid email', async () => {
      const env = createEnv();
      
      const res = await app.request(
        '/subscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'not-an-email' }),
        },
        env
      );
      
      expect(res.status).toBe(400);
    });

    it('should handle already subscribed email', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'sub_123',
        email: 'existing@example.com',
        status: 'confirmed',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/subscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'existing@example.com' }),
        },
        env
      );
      
      expect(res.status).toBe(409);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error?.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('should resend confirmation for pending subscriber', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'sub_123',
        email: 'pending@example.com',
        status: 'pending',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/subscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'pending@example.com' }),
        },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.requiresConfirmation).toBe(true);
    });
  });

  describe('GET /confirm/:token', () => {
    it('should confirm valid subscription', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'sub_123',
        email: 'test@example.com',
        status: 'pending',
        confirmationToken: 'valid-token',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request('/confirm/valid-token', {}, env);
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.message).toContain('confirmed');
    });

    it('should reject invalid token', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue(null);
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request('/confirm/invalid-token', {}, env);
      
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error?.code).toBe('INVALID_TOKEN');
    });

    it('should handle already confirmed subscription', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'sub_123',
        email: 'test@example.com',
        status: 'confirmed',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request('/confirm/some-token', {}, env);
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.message).toContain('already confirmed');
    });
  });

  describe('POST /unsubscribe', () => {
    it('should unsubscribe existing subscriber', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'sub_123',
        email: 'test@example.com',
        status: 'confirmed',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/unsubscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'test@example.com',
            token: 'unsub-token',
          }),
        },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should handle non-existent subscriber', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue(null);
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/unsubscribe',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'nonexistent@example.com',
            token: 'some-token',
          }),
        },
        env
      );
      
      expect(res.status).toBe(404);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error?.code).toBe('SUBSCRIBER_NOT_FOUND');
    });
  });

  describe('Tracking Routes', () => {
    it('GET /t/o/:id should return tracking pixel', async () => {
      const env = createEnv();
      const ctx = createMockExecutionCtx();
      
      const res = await app.request('/t/o/send_123', {}, env, ctx);
      
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('image/gif');
      expect(ctx.waitUntil).toHaveBeenCalled();
    });

    it('GET /t/c/:id should redirect to target URL', async () => {
      const env = createEnv();
      const ctx = createMockExecutionCtx();
      
      const targetUrl = 'https://example.com/article';
      const res = await app.request(
        `/t/c/send_123?url=${encodeURIComponent(targetUrl)}`,
        {},
        env,
        ctx
      );
      
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(targetUrl);
      expect(ctx.waitUntil).toHaveBeenCalled();
    });
  });
});

describe('Auth Routes', () => {
  describe('POST /auth/login', () => {
    it('should return success message for any email (security)', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue(null);
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'unknown@example.com' }),
        },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      // Should not reveal if email exists
      expect(body.data?.message).toContain('If this email is registered');
    });

    it('should create magic link for valid admin', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'user_123',
        email: 'admin@example.com',
        role: 'admin',
      });
      
      const env = createEnv({ DB: mockDB, ENVIRONMENT: 'development' });
      
      const res = await app.request(
        '/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'admin@example.com' }),
        },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });

    it('should reject invalid email format', async () => {
      const env = createEnv();
      
      const res = await app.request(
        '/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'not-valid-email' }),
        },
        env
      );
      
      expect(res.status).toBe(400);
    });
  });

  describe('POST /auth/verify', () => {
    it('should reject invalid token', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue(null);
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/auth/verify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: 'invalid-token' }),
        },
        env
      );
      
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error?.code).toBe('INVALID_TOKEN');
    });

    it('should reject expired token', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'token_123',
        user_id: 'user_123',
        expires_at: new Date(Date.now() - 60000).toISOString(), // Expired 1 minute ago
        email: 'admin@example.com',
        role: 'admin',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/auth/verify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: 'expired-token' }),
        },
        env
      );
      
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error?.code).toBe('TOKEN_EXPIRED');
    });

    it('should verify valid token and create session', async () => {
      const mockDB = createMockDB();
      mockDB.prepare().bind().first.mockResolvedValue({
        id: 'token_123',
        user_id: 'user_123',
        expires_at: new Date(Date.now() + 600000).toISOString(), // Valid for 10 minutes
        email: 'admin@example.com',
        role: 'admin',
      });
      
      const env = createEnv({ DB: mockDB });
      
      const res = await app.request(
        '/auth/verify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: 'valid-token' }),
        },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.user).toBeDefined();
      expect(body.data?.user?.email).toBe('admin@example.com');
      
      // Should set session cookie
      const setCookie = res.headers.get('Set-Cookie');
      expect(setCookie).toContain('session=');
    });
  });

  describe('POST /auth/logout', () => {
    it('should clear session cookie', async () => {
      const env = createEnv();
      
      const res = await app.request(
        '/auth/logout',
        { method: 'POST' },
        env
      );
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });
  });

  describe('GET /auth/me', () => {
    it('should return null user when not authenticated', async () => {
      const env = createEnv();
      
      const res = await app.request('/auth/me', {}, env);
      
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data?.user).toBeNull();
    });
  });
});

describe('CORS and Security', () => {
  it('should include CORS headers', async () => {
    const env = createEnv();
    
    const res = await app.request(
      '/health',
      {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:5173' },
      },
      env
    );
    
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeDefined();
  });

  it('should include security headers', async () => {
    const env = createEnv();
    
    const res = await app.request('/health', {}, env);
    
    // Secure headers middleware adds these
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});

describe('OpenAPI Documentation', () => {
  it('should serve OpenAPI spec', async () => {
    const env = createEnv();
    
    const res = await app.request('/openapi.json', {}, env);
    
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.openapi).toBe('3.0.0');
    expect(body.info).toBeDefined();
    expect(body.info.title).toBe('EdgePost API');
  });

  it('should serve Swagger UI', async () => {
    const env = createEnv();
    
    const res = await app.request('/docs', {}, env);
    
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('swagger-ui');
  });
});
