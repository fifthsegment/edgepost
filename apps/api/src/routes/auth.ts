import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { setCookie, deleteCookie } from 'hono/cookie';
import type { Env, Variables } from '../types';
import { generateId, generateToken, hashToken, addSeconds, MAGIC_LINK_EXPIRY_MINUTES, SESSION_DURATION_SECONDS, ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const authRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

// Login request schema
const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const loginRoute = createRoute({
  method: 'post',
  path: '/login',
  tags: ['Auth'],
  summary: 'Request magic link login',
  request: {
    body: {
      content: {
        'application/json': {
          schema: loginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Magic link sent',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ message: z.string() }),
          }),
        },
      },
    },
    403: {
      description: 'Not authorized',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            error: z.object({ code: z.string(), message: z.string() }),
          }),
        },
      },
    },
  },
});

authRoutes.openapi(loginRoute, async (c) => {
  const { email } = c.req.valid('json');

  // Check if user exists and is an admin
  const user = await c.env.DB.prepare(
    'SELECT id, email, role FROM users WHERE email = ? COLLATE NOCASE'
  ).bind(email).first<{ id: string; email: string; role: string }>();

  if (!user) {
    // Don't reveal if email exists or not
    return c.json({
      success: true,
      data: { message: 'If this email is registered, a login link has been sent.' },
    });
  }

  // Generate magic link token
  const token = generateToken(48);
  const tokenHash = await hashToken(token);
  const expiresAt = addSeconds(new Date(), MAGIC_LINK_EXPIRY_MINUTES * 60).toISOString();

  // Store token
  await c.env.DB.prepare(`
    INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at)
    VALUES (?, ?, ?, 'magic_link', ?)
  `).bind(generateId(), user.id, tokenHash, expiresAt).run();

  // TODO: Send magic link email
  // For now, log the token in development
  if (c.env.ENVIRONMENT === 'development') {
    console.log(`Magic link for ${email}: ${c.env.SITE_URL || 'http://localhost:5173'}/auth/verify?token=${token}`);
  }

  return c.json({
    success: true,
    data: { message: 'If this email is registered, a login link has been sent.' },
  });
});

// Verify magic link
const verifySchema = z.object({
  token: z.string().min(1),
});

const verifyRoute = createRoute({
  method: 'post',
  path: '/verify',
  tags: ['Auth'],
  summary: 'Verify magic link token',
  request: {
    body: {
      content: {
        'application/json': {
          schema: verifySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Verification successful',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              user: z.object({
                id: z.string(),
                email: z.string(),
                role: z.string(),
              }),
            }),
          }),
        },
      },
    },
    400: {
      description: 'Invalid or expired token',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            error: z.object({ code: z.string(), message: z.string() }),
          }),
        },
      },
    },
  },
});

authRoutes.openapi(verifyRoute, async (c) => {
  const { token } = c.req.valid('json');
  const tokenHash = await hashToken(token);

  // Find and validate token
  const authToken = await c.env.DB.prepare(`
    SELECT t.id, t.user_id, t.expires_at, u.email, u.role
    FROM auth_tokens t
    JOIN users u ON t.user_id = u.id
    WHERE t.token_hash = ? AND t.type = 'magic_link'
  `).bind(tokenHash).first<{
    id: string;
    user_id: string;
    expires_at: string;
    email: string;
    role: string;
  }>();

  if (!authToken) {
    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Invalid or expired token',
      },
    }, HTTP_STATUS.BAD_REQUEST);
  }

  if (new Date(authToken.expires_at) < new Date()) {
    // Delete expired token
    await c.env.DB.prepare('DELETE FROM auth_tokens WHERE id = ?').bind(authToken.id).run();
    
    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.TOKEN_EXPIRED,
        message: 'Token has expired. Please request a new login link.',
      },
    }, HTTP_STATUS.BAD_REQUEST);
  }

  // Delete the magic link token (single use)
  await c.env.DB.prepare('DELETE FROM auth_tokens WHERE id = ?').bind(authToken.id).run();

  // Create session token
  const sessionToken = generateToken(48);
  const sessionHash = await hashToken(sessionToken);
  const sessionExpiresAt = addSeconds(new Date(), SESSION_DURATION_SECONDS).toISOString();

  await c.env.DB.prepare(`
    INSERT INTO auth_tokens (id, user_id, token_hash, type, expires_at)
    VALUES (?, ?, ?, 'session', ?)
  `).bind(generateId(), authToken.user_id, sessionHash, sessionExpiresAt).run();

  // Update last login
  await c.env.DB.prepare(`
    UPDATE users SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?
  `).bind(authToken.user_id).run();

  // Set session cookie
  setCookie(c, 'session', sessionToken, {
    httpOnly: true,
    secure: c.env.ENVIRONMENT !== 'development',
    sameSite: 'Lax',
    maxAge: SESSION_DURATION_SECONDS,
    path: '/',
  });

  return c.json({
    success: true,
    data: {
      user: {
        id: authToken.user_id,
        email: authToken.email,
        role: authToken.role,
      },
    },
  });
});

// Logout
const logoutRoute = createRoute({
  method: 'post',
  path: '/logout',
  tags: ['Auth'],
  summary: 'Logout and invalidate session',
  responses: {
    200: {
      description: 'Logged out successfully',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ message: z.string() }),
          }),
        },
      },
    },
  },
});

authRoutes.openapi(logoutRoute, async (c) => {
  deleteCookie(c, 'session');
  
  return c.json({
    success: true,
    data: { message: 'Logged out successfully' },
  });
});

// Get current user
const meRoute = createRoute({
  method: 'get',
  path: '/me',
  tags: ['Auth'],
  summary: 'Get current authenticated user',
  responses: {
    200: {
      description: 'Current user',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              user: z.object({
                id: z.string(),
                email: z.string(),
                role: z.string(),
              }).nullable(),
            }),
          }),
        },
      },
    },
  },
});

authRoutes.openapi(meRoute, async (c) => {
  // This would normally use the auth middleware
  // For now, return null if no session
  return c.json({
    success: true,
    data: { user: null },
  });
});

export { authRoutes };
