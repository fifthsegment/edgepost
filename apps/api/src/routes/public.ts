import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';
import type { Env, Variables } from '../types';
import { DatabaseQueries } from '../db/queries';
import { generateId, generateConfirmationToken, addDays, ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const publicRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

// Subscribe schema
const subscribeSchema = z.object({
  email: z.string().email('Invalid email address'),
  listIds: z.array(z.string()).optional(),
  customFields: z.record(z.unknown()).optional(),
});

const subscribeResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    message: z.string(),
    requiresConfirmation: z.boolean(),
  }).optional(),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }).optional(),
});

// Subscribe route
const subscribeRoute = createRoute({
  method: 'post',
  path: '/subscribe',
  tags: ['Public'],
  summary: 'Subscribe to newsletter',
  request: {
    body: {
      content: {
        'application/json': {
          schema: subscribeSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Subscription successful',
      content: {
        'application/json': {
          schema: subscribeResponseSchema,
        },
      },
    },
    400: {
      description: 'Validation error',
      content: {
        'application/json': {
          schema: subscribeResponseSchema,
        },
      },
    },
    409: {
      description: 'Email already subscribed',
      content: {
        'application/json': {
          schema: subscribeResponseSchema,
        },
      },
    },
  },
});

publicRoutes.openapi(subscribeRoute, async (c) => {
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);

  // Check if subscriber already exists
  const existing = await db.getSubscriberByEmail(body.email);
  
  if (existing) {
    if (existing.status === 'confirmed') {
      return c.json({
        success: false,
        error: {
          code: ERROR_CODES.EMAIL_ALREADY_EXISTS,
          message: 'This email is already subscribed',
        },
      }, HTTP_STATUS.CONFLICT);
    }
    
    if (existing.status === 'pending') {
      // Resend confirmation
      return c.json({
        success: true,
        data: {
          message: 'Confirmation email has been resent. Please check your inbox.',
          requiresConfirmation: true,
        },
      });
    }
  }

  // Create new subscriber
  const subscriberId = generateId();
  const confirmationToken = generateConfirmationToken();
  const expiresAt = addDays(new Date(), 2).toISOString();

  const metadata = {
    source: c.req.header('Referer') || 'direct',
    userAgent: c.req.header('User-Agent'),
    ip: c.req.header('CF-Connecting-IP'),
    subscribedAt: new Date().toISOString(),
  };

  await db.createSubscriber({
    id: subscriberId,
    email: body.email,
    status: 'pending',
    confirmationToken,
    confirmationTokenExpiresAt: expiresAt,
    customFields: body.customFields,
    metadata,
  });

  // Add to lists
  const listIds = body.listIds?.length ? body.listIds : ['default'];
  for (const listId of listIds) {
    await db.addSubscriberToList(subscriberId, listId);
  }

  // TODO: Send confirmation email via email service

  return c.json({
    success: true,
    data: {
      message: 'Please check your email to confirm your subscription.',
      requiresConfirmation: true,
    },
  });
});

// Confirm subscription route
const confirmRoute = createRoute({
  method: 'get',
  path: '/confirm/{token}',
  tags: ['Public'],
  summary: 'Confirm email subscription',
  request: {
    params: z.object({
      token: z.string().min(1),
    }),
  },
  responses: {
    200: {
      description: 'Subscription confirmed',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ message: z.string() }).optional(),
            error: z.object({ code: z.string(), message: z.string() }).optional(),
          }),
        },
      },
    },
  },
});

publicRoutes.openapi(confirmRoute, async (c) => {
  const { token } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);

  const subscriber = await db.getSubscriberByConfirmationToken(token);

  if (!subscriber) {
    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.INVALID_TOKEN,
        message: 'Invalid or expired confirmation link',
      },
    }, HTTP_STATUS.BAD_REQUEST);
  }

  if (subscriber.status === 'confirmed') {
    return c.json({
      success: true,
      data: { message: 'Your subscription is already confirmed.' },
    });
  }

  await db.updateSubscriber(subscriber.id, {
    status: 'confirmed',
    confirmationToken: null,
    confirmedAt: new Date().toISOString(),
  });

  return c.json({
    success: true,
    data: { message: 'Your subscription has been confirmed. Thank you!' },
  });
});

// Unsubscribe route
const unsubscribeSchema = z.object({
  email: z.string().email(),
  token: z.string().min(1),
  reason: z.string().optional(),
});

const unsubscribeRoute = createRoute({
  method: 'post',
  path: '/unsubscribe',
  tags: ['Public'],
  summary: 'Unsubscribe from newsletter',
  request: {
    body: {
      content: {
        'application/json': {
          schema: unsubscribeSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Unsubscribed successfully',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ message: z.string() }).optional(),
            error: z.object({ code: z.string(), message: z.string() }).optional(),
          }),
        },
      },
    },
  },
});

publicRoutes.openapi(unsubscribeRoute, async (c) => {
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);

  const subscriber = await db.getSubscriberByEmail(body.email);

  if (!subscriber) {
    return c.json({
      success: false,
      error: {
        code: ERROR_CODES.SUBSCRIBER_NOT_FOUND,
        message: 'Subscriber not found',
      },
    }, HTTP_STATUS.NOT_FOUND);
  }

  // TODO: Validate unsubscribe token

  await db.updateSubscriber(subscriber.id, {
    status: 'unsubscribed',
    unsubscribedAt: new Date().toISOString(),
  });

  return c.json({
    success: true,
    data: { message: 'You have been unsubscribed successfully.' },
  });
});

// Track open route (1x1 pixel)
const trackOpenRoute = createRoute({
  method: 'get',
  path: '/t/o/{id}',
  tags: ['Tracking'],
  summary: 'Track email open',
  request: {
    params: z.object({
      id: z.string().min(1),
    }),
  },
  responses: {
    200: {
      description: 'Tracking pixel',
    },
  },
});

publicRoutes.openapi(trackOpenRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);

  // Update send record (fire and forget)
  c.executionCtx.waitUntil(db.updateSendOpened(id));

  // Return 1x1 transparent GIF
  const pixel = new Uint8Array([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00,
    0x80, 0x00, 0x00, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21,
    0xf9, 0x04, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c, 0x00, 0x00,
    0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44,
    0x01, 0x00, 0x3b,
  ]);

  return new Response(pixel, {
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
});

// Track click route
const trackClickRoute = createRoute({
  method: 'get',
  path: '/t/c/{id}',
  tags: ['Tracking'],
  summary: 'Track link click',
  request: {
    params: z.object({
      id: z.string().min(1),
    }),
    query: z.object({
      url: z.string().url(),
    }),
  },
  responses: {
    302: {
      description: 'Redirect to target URL',
    },
  },
});

publicRoutes.openapi(trackClickRoute, async (c) => {
  const { id } = c.req.valid('param');
  const { url } = c.req.valid('query');
  const db = new DatabaseQueries(c.env.DB);

  // Update send and create click record (fire and forget)
  c.executionCtx.waitUntil((async () => {
    await db.updateSendClicked(id);
    await db.createClick({ id: generateId(), sendId: id, url });
  })());

  return c.redirect(url, 302);
});

export { publicRoutes };
