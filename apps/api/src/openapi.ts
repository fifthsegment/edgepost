export const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'EdgePost API',
    version: '1.0.0',
    description: 'Newsletter platform API running on Cloudflare Workers',
  },
  servers: [
    { url: 'http://localhost:8787', description: 'Development' },
    { url: 'https://api.edgepost.example.com', description: 'Production' },
  ],
  tags: [
    { name: 'Public', description: 'Public endpoints for subscription management' },
    { name: 'Auth', description: 'Authentication endpoints' },
    { name: 'Campaigns', description: 'Campaign management (requires auth)' },
    { name: 'Subscribers', description: 'Subscriber management (requires auth)' },
    { name: 'Lists', description: 'List management (requires auth)' },
    { name: 'Analytics', description: 'Analytics and reporting (requires auth)' },
    { name: 'Tracking', description: 'Email tracking endpoints' },
  ],
  components: {
    securitySchemes: {
      apiKey: {
        type: 'apiKey',
        in: 'header',
        name: 'X-API-Key',
        description: 'API key for authentication',
      },
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'session',
        description: 'Session cookie',
      },
    },
  },
};
