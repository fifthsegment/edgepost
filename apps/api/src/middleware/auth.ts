import type { Context, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { getCookie } from 'hono/cookie';
import type { Env, Variables, AuthUser } from '../types';
import { hashToken } from '@edgepost/shared';

export const requireAuth: MiddlewareHandler<{ Bindings: Env; Variables: Variables }> = async (c, next) => {
  const user = await getAuthUser(c);
  
  if (!user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }
  
  c.set('user', user);
  await next();
};

export const optionalAuth: MiddlewareHandler<{ Bindings: Env; Variables: Variables }> = async (c, next) => {
  const user = await getAuthUser(c);
  if (user) {
    c.set('user', user);
  }
  await next();
};

export const requireRole = (...roles: AuthUser['role'][]): MiddlewareHandler<{ Bindings: Env; Variables: Variables }> => {
  return async (c, next) => {
    const user = c.get('user');
    
    if (!user) {
      throw new HTTPException(401, { message: 'Unauthorized' });
    }
    
    if (!roles.includes(user.role)) {
      throw new HTTPException(403, { message: 'Forbidden' });
    }
    
    await next();
  };
};

async function getAuthUser(c: Context<{ Bindings: Env; Variables: Variables }>): Promise<AuthUser | null> {
  // Try API key first
  const apiKey = c.req.header('X-API-Key') || c.req.header('Authorization')?.replace('Bearer ', '');
  
  if (apiKey?.startsWith('cm_')) {
    return await validateApiKey(c, apiKey);
  }
  
  // Try session cookie
  const sessionToken = getCookie(c, 'session');
  if (sessionToken) {
    return await validateSession(c, sessionToken);
  }
  
  return null;
}

async function validateApiKey(c: Context<{ Bindings: Env }>, apiKey: string): Promise<AuthUser | null> {
  const tokenHash = await hashToken(apiKey);
  
  const result = await c.env.DB.prepare(`
    SELECT u.id, u.email, u.role, t.expires_at
    FROM auth_tokens t
    JOIN users u ON t.user_id = u.id
    WHERE t.token_hash = ? AND t.type = 'api_key'
  `).bind(tokenHash).first<{ id: string; email: string; role: string; expires_at: string | null }>();
  
  if (!result) return null;
  
  if (result.expires_at && new Date(result.expires_at) < new Date()) {
    return null;
  }
  
  // Update last used
  await c.env.DB.prepare(`
    UPDATE auth_tokens SET last_used_at = datetime('now') WHERE token_hash = ?
  `).bind(tokenHash).run();
  
  return {
    id: result.id,
    email: result.email,
    role: result.role as AuthUser['role'],
  };
}

async function validateSession(c: Context<{ Bindings: Env }>, sessionToken: string): Promise<AuthUser | null> {
  const tokenHash = await hashToken(sessionToken);
  
  const result = await c.env.DB.prepare(`
    SELECT u.id, u.email, u.role, t.expires_at
    FROM auth_tokens t
    JOIN users u ON t.user_id = u.id
    WHERE t.token_hash = ? AND t.type = 'session'
  `).bind(tokenHash).first<{ id: string; email: string; role: string; expires_at: string | null }>();
  
  if (!result) return null;
  
  if (result.expires_at && new Date(result.expires_at) < new Date()) {
    return null;
  }
  
  return {
    id: result.id,
    email: result.email,
    role: result.role as AuthUser['role'],
  };
}
