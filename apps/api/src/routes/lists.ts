import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env, Variables } from '../types';
import { requireAuth } from '../middleware/auth';
import { DatabaseQueries } from '../db/queries';
import { ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const listRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

listRoutes.use('*', requireAuth);

const listSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isDefault: z.boolean(),
  isPublic: z.boolean(),
  subscriberCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const createListSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/).optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  isDefault: z.boolean().optional(),
  isPublic: z.boolean().optional(),
});

// List all lists
const listAllRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Lists'],
  summary: 'Get all subscriber lists',
  responses: {
    200: {
      description: 'List of subscriber lists',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ lists: z.array(listSchema) }),
          }),
        },
      },
    },
  },
});

listRoutes.openapi(listAllRoute, async (c) => {
  const db = new DatabaseQueries(c.env.DB);
  const lists = await db.getAllLists();
  return c.json({ success: true, data: { lists } });
});

// Get single list
const getRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Lists'],
  summary: 'Get list by ID',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'List details',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ list: listSchema }),
          }),
        },
      },
    },
  },
});

listRoutes.openapi(getRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);
  const list = await db.getListById(id);
  
  if (!list) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.LIST_NOT_FOUND, message: 'List not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  return c.json({ success: true, data: { list } });
});

// Create list
const createListRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Lists'],
  summary: 'Create new subscriber list',
  request: {
    body: { content: { 'application/json': { schema: createListSchema } } },
  },
  responses: {
    201: {
      description: 'List created',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ list: listSchema }),
          }),
        },
      },
    },
  },
});

listRoutes.openapi(createListRoute, async (c) => {
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  
  const id = body.id || body.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  
  const existing = await db.getListById(id);
  if (existing) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.CONFLICT, message: 'List with this ID already exists' },
    }, HTTP_STATUS.CONFLICT);
  }
  
  await c.env.DB.prepare(`
    INSERT INTO lists (id, name, description, is_default, is_public)
    VALUES (?, ?, ?, ?, ?)
  `).bind(
    id,
    body.name,
    body.description || null,
    body.isDefault ? 1 : 0,
    body.isPublic !== false ? 1 : 0
  ).run();
  
  const list = await db.getListById(id);
  return c.json({ success: true, data: { list } }, HTTP_STATUS.CREATED);
});

// Update list
const updateListSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  isDefault: z.boolean().optional(),
  isPublic: z.boolean().optional(),
});

const updateRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Lists'],
  summary: 'Update subscriber list',
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { 'application/json': { schema: updateListSchema } } },
  },
  responses: {
    200: {
      description: 'List updated',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ list: listSchema }),
          }),
        },
      },
    },
  },
});

listRoutes.openapi(updateRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  
  const existing = await db.getListById(id);
  if (!existing) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.LIST_NOT_FOUND, message: 'List not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  const updates: string[] = [];
  const values: unknown[] = [];
  
  if (body.name !== undefined) {
    updates.push('name = ?');
    values.push(body.name);
  }
  if (body.description !== undefined) {
    updates.push('description = ?');
    values.push(body.description);
  }
  if (body.isDefault !== undefined) {
    updates.push('is_default = ?');
    values.push(body.isDefault ? 1 : 0);
  }
  if (body.isPublic !== undefined) {
    updates.push('is_public = ?');
    values.push(body.isPublic ? 1 : 0);
  }
  
  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    values.push(id);
    
    await c.env.DB.prepare(`UPDATE lists SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
  }
  
  const list = await db.getListById(id);
  return c.json({ success: true, data: { list } });
});

// Delete list
const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Lists'],
  summary: 'Delete subscriber list',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'List deleted',
      content: {
        'application/json': {
          schema: z.object({ success: z.boolean(), data: z.object({ message: z.string() }) }),
        },
      },
    },
  },
});

listRoutes.openapi(deleteRoute, async (c) => {
  const { id } = c.req.valid('param');
  
  if (id === 'default') {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.FORBIDDEN, message: 'Cannot delete the default list' },
    }, HTTP_STATUS.FORBIDDEN);
  }
  
  await c.env.DB.prepare('DELETE FROM lists WHERE id = ?').bind(id).run();
  
  return c.json({ success: true, data: { message: 'List deleted' } });
});

export { listRoutes };
