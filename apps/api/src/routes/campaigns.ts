import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env, Variables } from '../types';
import { requireAuth } from '../middleware/auth';
import { DatabaseQueries } from '../db/queries';
import { generateId, ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const campaignRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

campaignRoutes.use('*', requireAuth);

const campaignSchema = z.object({
  id: z.string(),
  title: z.string(),
  subject: z.string(),
  previewText: z.string().nullable(),
  contentHtml: z.string(),
  contentText: z.string().nullable(),
  status: z.enum(['draft', 'scheduled', 'sending', 'sent', 'failed']),
  listIds: z.array(z.string()),
  scheduledAt: z.string().nullable(),
  sentAt: z.string().nullable(),
  totalRecipients: z.number(),
  totalSent: z.number(),
  totalOpened: z.number(),
  totalClicked: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const createCampaignSchema = z.object({
  title: z.string().min(1),
  subject: z.string().min(1),
  previewText: z.string().optional(),
  contentHtml: z.string().min(1),
  contentText: z.string().optional(),
  contentJson: z.record(z.unknown()).optional(),
  listIds: z.array(z.string()).min(1),
  scheduledAt: z.string().optional(),
});

const updateCampaignSchema = z.object({
  title: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  previewText: z.string().optional(),
  contentHtml: z.string().optional(),
  contentText: z.string().optional(),
  contentJson: z.record(z.unknown()).optional(),
  listIds: z.array(z.string()).optional(),
  scheduledAt: z.string().nullable().optional(),
});

// List campaigns
const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Campaigns'],
  summary: 'List all campaigns',
  request: {
    query: z.object({
      status: z.enum(['draft', 'scheduled', 'sending', 'sent', 'failed']).optional(),
    }),
  },
  responses: {
    200: {
      description: 'List of campaigns',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ campaigns: z.array(campaignSchema) }),
          }),
        },
      },
    },
  },
});

campaignRoutes.openapi(listRoute, async (c) => {
  const { status } = c.req.valid('query');
  const db = new DatabaseQueries(c.env.DB);
  const campaigns = await db.getAllCampaigns(status);
  return c.json({ success: true, data: { campaigns } });
});

// Get single campaign
const getRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Campaigns'],
  summary: 'Get campaign by ID',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'Campaign details',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ campaign: campaignSchema }),
          }),
        },
      },
    },
    404: {
      description: 'Campaign not found',
    },
  },
});

campaignRoutes.openapi(getRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);
  const campaign = await db.getCampaignById(id);
  
  if (!campaign) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Campaign not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  return c.json({ success: true, data: { campaign } });
});

// Create campaign
const createCampaignRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Campaigns'],
  summary: 'Create new campaign',
  request: {
    body: { content: { 'application/json': { schema: createCampaignSchema } } },
  },
  responses: {
    201: {
      description: 'Campaign created',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ campaign: campaignSchema }),
          }),
        },
      },
    },
  },
});

campaignRoutes.openapi(createCampaignRoute, async (c) => {
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  const id = generateId();
  
  await db.createCampaign({
    id,
    title: body.title,
    subject: body.subject,
    previewText: body.previewText,
    contentHtml: body.contentHtml,
    contentText: body.contentText,
    contentJson: body.contentJson,
    listIds: body.listIds,
  });
  
  const campaign = await db.getCampaignById(id);
  return c.json({ success: true, data: { campaign } }, HTTP_STATUS.CREATED);
});

// Update campaign
const updateRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Campaigns'],
  summary: 'Update campaign',
  request: {
    params: z.object({ id: z.string() }),
    body: { content: { 'application/json': { schema: updateCampaignSchema } } },
  },
  responses: {
    200: {
      description: 'Campaign updated',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({ campaign: campaignSchema }),
          }),
        },
      },
    },
  },
});

campaignRoutes.openapi(updateRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  
  const existing = await db.getCampaignById(id);
  if (!existing) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Campaign not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  if (existing.status !== 'draft') {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.CAMPAIGN_ALREADY_SENT, message: 'Cannot edit a campaign that has been sent or is sending' },
    }, HTTP_STATUS.BAD_REQUEST);
  }
  
  await db.updateCampaign(id, body);
  const campaign = await db.getCampaignById(id);
  return c.json({ success: true, data: { campaign } });
});

// Delete campaign
const deleteRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Campaigns'],
  summary: 'Delete campaign',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'Campaign deleted',
      content: {
        'application/json': {
          schema: z.object({ success: z.boolean(), data: z.object({ message: z.string() }) }),
        },
      },
    },
  },
});

campaignRoutes.openapi(deleteRoute, async (c) => {
  const { id } = c.req.valid('param');
  const db = new DatabaseQueries(c.env.DB);
  
  const existing = await db.getCampaignById(id);
  if (!existing) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Campaign not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  await db.deleteCampaign(id);
  return c.json({ success: true, data: { message: 'Campaign deleted' } });
});

// Send campaign
const sendRoute = createRoute({
  method: 'post',
  path: '/{id}/send',
  tags: ['Campaigns'],
  summary: 'Send campaign to subscribers',
  request: {
    params: z.object({ id: z.string() }),
    body: {
      content: {
        'application/json': {
          schema: z.object({ scheduledAt: z.string().optional() }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Campaign queued for sending',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              message: z.string(),
              totalRecipients: z.number(),
            }),
          }),
        },
      },
    },
  },
});

campaignRoutes.openapi(sendRoute, async (c) => {
  const { id } = c.req.valid('param');
  const body = c.req.valid('json');
  const db = new DatabaseQueries(c.env.DB);
  
  const campaign = await db.getCampaignById(id);
  if (!campaign) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Campaign not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  if (campaign.status !== 'draft') {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.CAMPAIGN_ALREADY_SENT, message: 'Campaign has already been sent or is sending' },
    }, HTTP_STATUS.BAD_REQUEST);
  }
  
  // Get subscriber count for target lists
  const listIdsStr = campaign.listIds.map(() => '?').join(',');
  const countResult = await c.env.DB.prepare(`
    SELECT COUNT(DISTINCT s.id) as count
    FROM subscribers s
    JOIN subscriber_lists sl ON s.id = sl.subscriber_id
    WHERE sl.list_id IN (${listIdsStr}) AND s.status = 'confirmed'
  `).bind(...campaign.listIds).first<{ count: number }>();
  
  const totalRecipients = countResult?.count || 0;
  
  if (body.scheduledAt) {
    await db.updateCampaign(id, {
      status: 'scheduled',
      scheduledAt: body.scheduledAt,
      totalRecipients,
    });
    return c.json({
      success: true,
      data: {
        message: 'Campaign scheduled for sending',
        totalRecipients,
      },
    });
  }
  
  // Queue for immediate sending
  await db.updateCampaign(id, {
    status: 'sending',
    totalRecipients,
  });
  
  // TODO: Queue email sending via Cloudflare Queues
  
  return c.json({
    success: true,
    data: {
      message: 'Campaign queued for sending',
      totalRecipients,
    },
  });
});

export { campaignRoutes };
