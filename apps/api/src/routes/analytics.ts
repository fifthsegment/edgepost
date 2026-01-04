import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import type { Env, Variables } from '../types';
import { requireAuth } from '../middleware/auth';
import { DatabaseQueries } from '../db/queries';
import { ERROR_CODES, HTTP_STATUS } from '@edgepost/shared';

const analyticsRoutes = new OpenAPIHono<{ Bindings: Env; Variables: Variables }>();

analyticsRoutes.use('*', requireAuth);

// Overview analytics
const overviewRoute = createRoute({
  method: 'get',
  path: '/overview',
  tags: ['Analytics'],
  summary: 'Get dashboard overview analytics',
  responses: {
    200: {
      description: 'Overview statistics',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              totalSubscribers: z.number(),
              confirmedSubscribers: z.number(),
              unsubscribedCount: z.number(),
              totalCampaigns: z.number(),
              sentCampaigns: z.number(),
              totalSent: z.number(),
              totalOpened: z.number(),
              totalClicked: z.number(),
              openRate: z.number(),
              clickRate: z.number(),
              recentSubscribers: z.number(),
              recentUnsubscribes: z.number(),
            }),
          }),
        },
      },
    },
  },
});

analyticsRoutes.openapi(overviewRoute, async (c) => {
  const db = c.env.DB;
  
  // Subscriber stats
  const subscriberStats = await db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
      SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END) as unsubscribed,
      SUM(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 ELSE 0 END) as recent_subscribers,
      SUM(CASE WHEN unsubscribed_at >= datetime('now', '-30 days') THEN 1 ELSE 0 END) as recent_unsubscribes
    FROM subscribers
  `).first<{
    total: number;
    confirmed: number;
    unsubscribed: number;
    recent_subscribers: number;
    recent_unsubscribes: number;
  }>();
  
  // Campaign stats
  const campaignStats = await db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
      SUM(total_sent) as total_sent,
      SUM(total_opened) as total_opened,
      SUM(total_clicked) as total_clicked
    FROM campaigns
  `).first<{
    total: number;
    sent: number;
    total_sent: number;
    total_opened: number;
    total_clicked: number;
  }>();
  
  const totalSent = campaignStats?.total_sent || 0;
  const totalOpened = campaignStats?.total_opened || 0;
  const totalClicked = campaignStats?.total_clicked || 0;
  
  return c.json({
    success: true,
    data: {
      totalSubscribers: subscriberStats?.total || 0,
      confirmedSubscribers: subscriberStats?.confirmed || 0,
      unsubscribedCount: subscriberStats?.unsubscribed || 0,
      totalCampaigns: campaignStats?.total || 0,
      sentCampaigns: campaignStats?.sent || 0,
      totalSent,
      totalOpened,
      totalClicked,
      openRate: totalSent > 0 ? Math.round((totalOpened / totalSent) * 100 * 100) / 100 : 0,
      clickRate: totalSent > 0 ? Math.round((totalClicked / totalSent) * 100 * 100) / 100 : 0,
      recentSubscribers: subscriberStats?.recent_subscribers || 0,
      recentUnsubscribes: subscriberStats?.recent_unsubscribes || 0,
    },
  });
});

// Campaign analytics
const campaignAnalyticsRoute = createRoute({
  method: 'get',
  path: '/campaign/{id}',
  tags: ['Analytics'],
  summary: 'Get analytics for specific campaign',
  request: {
    params: z.object({ id: z.string() }),
  },
  responses: {
    200: {
      description: 'Campaign analytics',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              sends: z.number(),
              delivered: z.number(),
              opened: z.number(),
              clicked: z.number(),
              bounced: z.number(),
              openRate: z.number(),
              clickRate: z.number(),
              bounceRate: z.number(),
              topLinks: z.array(z.object({ url: z.string(), clicks: z.number() })),
            }),
          }),
        },
      },
    },
  },
});

analyticsRoutes.openapi(campaignAnalyticsRoute, async (c) => {
  const { id } = c.req.valid('param');
  const dbQueries = new DatabaseQueries(c.env.DB);
  
  const campaign = await dbQueries.getCampaignById(id);
  if (!campaign) {
    return c.json({
      success: false,
      error: { code: ERROR_CODES.NOT_FOUND, message: 'Campaign not found' },
    }, HTTP_STATUS.NOT_FOUND);
  }
  
  // Send stats
  const sendStats = await c.env.DB.prepare(`
    SELECT 
      COUNT(*) as sends,
      SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered,
      SUM(CASE WHEN opened_at IS NOT NULL THEN 1 ELSE 0 END) as opened,
      SUM(CASE WHEN clicked_at IS NOT NULL THEN 1 ELSE 0 END) as clicked,
      SUM(CASE WHEN status = 'bounced' THEN 1 ELSE 0 END) as bounced
    FROM sends WHERE campaign_id = ?
  `).bind(id).first<{
    sends: number;
    delivered: number;
    opened: number;
    clicked: number;
    bounced: number;
  }>();
  
  // Top links
  const topLinks = await c.env.DB.prepare(`
    SELECT c.url, COUNT(*) as clicks
    FROM clicks c
    JOIN sends s ON c.send_id = s.id
    WHERE s.campaign_id = ?
    GROUP BY c.url
    ORDER BY clicks DESC
    LIMIT 10
  `).bind(id).all<{ url: string; clicks: number }>();
  
  const sends = sendStats?.sends || 0;
  const opened = sendStats?.opened || 0;
  const clicked = sendStats?.clicked || 0;
  const bounced = sendStats?.bounced || 0;
  
  return c.json({
    success: true,
    data: {
      sends,
      delivered: sendStats?.delivered || 0,
      opened,
      clicked,
      bounced,
      openRate: sends > 0 ? Math.round((opened / sends) * 100 * 100) / 100 : 0,
      clickRate: sends > 0 ? Math.round((clicked / sends) * 100 * 100) / 100 : 0,
      bounceRate: sends > 0 ? Math.round((bounced / sends) * 100 * 100) / 100 : 0,
      topLinks: topLinks.results || [],
    },
  });
});

// Growth chart data
const growthRoute = createRoute({
  method: 'get',
  path: '/growth',
  tags: ['Analytics'],
  summary: 'Get subscriber growth over time',
  request: {
    query: z.object({
      days: z.string().optional().transform((v) => parseInt(v || '30', 10)),
    }),
  },
  responses: {
    200: {
      description: 'Growth data',
      content: {
        'application/json': {
          schema: z.object({
            success: z.boolean(),
            data: z.object({
              growth: z.array(z.object({
                date: z.string(),
                subscribers: z.number(),
                unsubscribes: z.number(),
              })),
            }),
          }),
        },
      },
    },
  },
});

analyticsRoutes.openapi(growthRoute, async (c) => {
  const { days } = c.req.valid('query');
  
  const results = await c.env.DB.prepare(`
    SELECT 
      date(created_at) as date,
      COUNT(*) as subscribers,
      0 as unsubscribes
    FROM subscribers
    WHERE created_at >= datetime('now', '-' || ? || ' days')
    GROUP BY date(created_at)
    ORDER BY date ASC
  `).bind(days).all<{ date: string; subscribers: number; unsubscribes: number }>();
  
  return c.json({
    success: true,
    data: { growth: results.results || [] },
  });
});

export { analyticsRoutes };
