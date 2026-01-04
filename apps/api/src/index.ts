import { OpenAPIHono } from '@hono/zod-openapi';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { prettyJSON } from 'hono/pretty-json';

import type { Env } from './types';
import { publicRoutes } from './routes/public';
import { authRoutes } from './routes/auth';
import { campaignRoutes } from './routes/campaigns';
import { subscriberRoutes } from './routes/subscribers';
import { listRoutes } from './routes/lists';
import { analyticsRoutes } from './routes/analytics';
import { errorHandler } from './middleware/error-handler';
import { openApiSpec } from './openapi';

const app = new OpenAPIHono<{ Bindings: Env }>();

// Global middleware
app.use('*', logger());
app.use('*', secureHeaders());
app.use('*', prettyJSON());
app.use('*', cors({
  origin: (origin) => origin || '*',
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
}));

// Error handler
app.onError(errorHandler);

// Health check
app.get('/health', (c) => c.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Mount routes
app.route('/', publicRoutes);
app.route('/auth', authRoutes);
app.route('/campaigns', campaignRoutes);
app.route('/subscribers', subscriberRoutes);
app.route('/lists', listRoutes);
app.route('/analytics', analyticsRoutes);

// OpenAPI spec endpoint
app.get('/openapi.json', (c) => c.json(openApiSpec));

// Swagger UI
app.get('/docs', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>EdgePost API Documentation</title>
        <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
      </head>
      <body>
        <div id="swagger-ui"></div>
        <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
        <script>
          SwaggerUIBundle({
            url: '/openapi.json',
            dom_id: '#swagger-ui',
          });
        </script>
      </body>
    </html>
  `);
});

export default app;
