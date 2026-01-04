import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env, Variables } from '../types';
import { requireAuth } from '../middleware/auth';
import { DatabaseQueries } from '../db/queries';
import { generateId, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const subscriberRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

subscriberRoutes.use('*', requireAuth);

const subscriberSchema = z.object({
  id: z.string(),
  email: z.string(),
  status: z.enum(['pending', 'confirmed', 'unsubscribed', 'bounced', 'complained']),
  confirmedAt: z.string().nullable(),
  unsubscribedAt: z.string().nullable(),
  customFields: z.record(z.unknown()).nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// List subscribers
const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Subscribers'],
  summary: 'List subscribers with pagination',
  request: {
    query: z.object({
      page: z.string().optional().transform((v) => parseInt(v || '1', 10)),
      perPage: z.string().optional().transform((v) => Math.min(parseInt(v || String(DEFAULT_PAGE_SIZE), 10), MAX_PAGE_SIZE)),
      status: z.enum(['pending', 'confirmed', 'unsubscribed', 'bounced', 'complained']).optional(),
      listId: z.string().optional(),
      search: z.string().optional(),
    }),
  },
  responses: {
    200: {
      description: 'List of subscribers',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ subscribers: z.array(subscriberSchema) }),
            meta: z.object({
              page: z.number(),
              perPage: z.number(),
              total: z.number(),
              totalPages: z.number(),
            }),
          }),
        },
      },
    },
  },
});

subscriberRoutes.openapi(listRoute, async (c) => {
  const { page, perPage, status, listId, search } = c.req.valid('query');
  
  let query = 'SELECT s.* FROM subscribers s';
  let countQuery = 'SELECT COUNT(*) as total FROM subscribers s';
  const conditions: string[] = [];
  const params: unknown[] = [];
  
  if (listId) {
    query += ' JOIN subscriber_lists sl ON s.id = sl.subscriber_id';
    countQuery += ' JOIN subscriber_lists sl ON s.id = sl.subscriber_id';
    conditions.push('sl.list_id = ?');
    params.push(listId);
  }
  
  if (status) {
    conditions.push('s.status = ?');
    params.push(status);
  }
  
  if (search) {
    conditions.push('s.email LIKE ?');
    params.push(`%${search}%`);
  }
  
  if (conditions.length > 0) {
    const where = ' WHERE ' + conditions.join(' AND ');
    query += where;
    countQuery += where;
  }
  
  // Get total count
  const countResult = await c.env.DB.prepare(countQuery).bind(...params).first<{ total: number }>();
  const total = countResult?.total || 0;
  
  // Get paginated results
  const offset = (page - 1) * perPage;
  query += ' ORDER BY s.created_at DESC LIMIT ? OFFSET ?';
  
  const results = await c.env.DB.prepare(query).bind(...params, perPage, offset).all();
  
  const subscribers = results.results.map((row) => ({
    id: row.id as string,
    email: row.email as string,
    status: row.status as string,
    confirmedAt: row.confirmed_at as string | null,
    unsubscribedAt: row.unsubscribed_at as string | null,
    customFields: row.custom_fields ? JSON.parse(row.custom_fields as string) : null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }));
  
  return c.json({
    success: true,
    data: { subscribers },
    meta: {
      page,
      perPage,
      total,
      totalPages: Math.ceil(total / perPage),
    },
  });
});

// Get single subscriber
const getRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Subscribers'],
  summary: 'Get subscriber by ID',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'Subscriber details',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ subscriber: subscriberSchema }),
          }),
        },
      },
    },
  },
});

subscriberRoutes.openapi(getRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);
  const subscriber = await db.getSubscriberById(id);
  
  if (!subscriber) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.SUBSCRIBER_NOT_FOUND, message: 'Subscriber not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  return c.json({ success: true, data: { subscriber } });
});

// Import subscribers
const importSchema = z.object({
  subscribers: z.array(z.object({
    email: z.string().email(),
    customFields: z.record(z.unknown()).optional(),
  })),
  listIds: z.array(z.string()).optional(),
  skipConfirmation: z.boolean().optional(),
});

const importRoute = createRoute({
  method: 'post',
  path: '/import',
  tags: ['Subscribers'],
  summary: 'Bulk import subscribers',
  request: {
    body: { content: { 'application/json': { schema: importSchema } } },
  },
  responses: {
    200: {
      description: 'Import results',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              imported: z.number(),
              skipped: z.number(),
              errors: z.array(z.object({ email: z.string(), error: z.string() })),
            }),
          }),
        },
      },
    },
  },
});

subscriberRoutes.openapi(importRoute, async (c) => {
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  
  let imported = 0;
  let skipped = 0;
  const errors: { email: string; error: string }[] = [];
  
  const listIds = body.listIds?.length ? body.listIds : ['default'];
  const status = body.skipConfirmation ? 'confirmed' : 'pending';
  
  for (const sub of body.subscribers) {
    try {
      const existing = await db.getSubscriberByEmail(sub.email);
      if (existing) {
        skipped++;
        continue;
      }
      
      const id = generateId();
      await db.createSubscriber({
        id,
        email: sub.email,
        status,
        customFields: sub.customFields,
      });
      
      for (const listId of listIds) {
        await db.addSubscriberToList(id, listId);
      }
      
      imported++;
    } catch (err) {
      errors.push({ email: sub.email, error: 'Failed to import' });
    }
  }
  
  return c.json({
    success: true,
    data: { imported, skipped, errors },
  });
});

// Delete subscriber
const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Subscribers'],
  summary: 'Delete subscriber',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'Subscriber deleted',
      content: {
        'application/json': {
          schema: z.object({ success: z.boolean(), data: z.object({ message: z.string() }) }),
        },
      },
    },
  },
});

subscriberRoutes.openapi(deleteRoute, async (c) => {
  const { id } = c.req.valid('param');
  
  await c.env.DB.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
  
  return c.json({ success: true, data: { message: 'Subscriber deleted' } });
});

export { subscriberRoutes };
