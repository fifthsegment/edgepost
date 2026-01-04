# EdgePost

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers%20%7C%20D1%20%7C%20Pages-orange.svg)](https://www.cloudflare.com/)

Open-source newsletter platform built entirely on Cloudflare's edge infrastructure. Deploy your own newsletter service with zero server management.

## Features

- **Subscriber Management** - Double opt-in flow, subscriber lists, custom fields
- **Campaign Builder** - Create and preview HTML/text email campaigns
- **Analytics** - Track opens, clicks, and subscriber growth
- **Passwordless Auth** - Magic link authentication for admin access
- **API-First** - Full REST API with OpenAPI documentation at `/docs`
- **Free Tier Friendly** - Runs within Cloudflare's generous free limits

## Tech Stack

| Component | Technology |
|-----------|------------|
| API | [Hono](https://hono.dev/) on Cloudflare Workers |
| Database | Cloudflare D1 (SQLite at the edge) |
| Frontend | React + [shadcn/ui](https://ui.shadcn.com/) on Cloudflare Pages |
| Email Templates | [React Email](https://react.email/) |
| Email Delivery | [Resend](https://resend.com/) |

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- Cloudflare account
- Resend account (for email delivery)

### Local Development

```bash
git clone https://github.com/fifthsegment/edgepost.git
cd edgepost
pnpm install
pnpm --filter @edgepost/api db:migrate:local
pnpm dev
```

The API runs at `http://localhost:8787` and the frontend at `http://localhost:5173`.

### Production Deployment

1. **Fork this repository**

2. **Add GitHub Secrets**

   Navigate to Settings > Secrets and variables > Actions and add:

   | Secret | Description |
   |--------|-------------|
   | `CLOUDFLARE_API_TOKEN` | [Create token](https://dash.cloudflare.com/profile/api-tokens) with "Edit Cloudflare Workers" template |
   | `CLOUDFLARE_ACCOUNT_ID` | Found in your Cloudflare Dashboard URL |
   | `RESEND_API_KEY` | From [resend.com/api-keys](https://resend.com/api-keys) |
   | `FROM_EMAIL` | Your verified sender email in Resend |
   | `SITE_URL` | Your frontend URL (e.g., `https://edgepost-web.pages.dev`) |

3. **Push to main**

   GitHub Actions will automatically:
   - Create the D1 database
   - Run migrations
   - Deploy the API to Cloudflare Workers
   - Deploy the frontend to Cloudflare Pages

## Project Structure

```
edgepost/
├── apps/
│   ├── api/                 # Cloudflare Workers API (Hono)
│   └── web/                 # React frontend (Vite)
├── packages/
│   ├── config/              # Shared configuration schema
│   ├── shared/              # Shared types and utilities
│   └── email-templates/     # React Email templates
└── migrations/              # D1 database migrations
```

## API Endpoints

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/subscribe` | Subscribe to newsletter |
| GET | `/confirm/:token` | Confirm subscription |
| POST | `/unsubscribe` | Unsubscribe from newsletter |

### Admin (requires authentication)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/campaigns` | List all campaigns |
| POST | `/campaigns` | Create campaign |
| POST | `/campaigns/:id/send` | Send campaign |
| GET | `/subscribers` | List subscribers |
| GET | `/lists` | List subscriber lists |
| GET | `/analytics/overview` | Dashboard statistics |

Full API documentation available at `/docs` when running.

## Free Tier Capacity

| Service | Limit | Estimated Capacity |
|---------|-------|-------------------|
| Workers | 100K requests/day | ~3,000 subscribers |
| D1 | 5M reads/day | All operations |
| Pages | Unlimited | Frontend hosting |
| Resend | 3K emails/month | ~100 emails/day |

## Configuration

Copy `edgepost.config.example.ts` to `edgepost.config.ts` and customize:

```typescript
import { defineConfig } from '@edgepost/config';

export default defineConfig({
  site: {
    name: 'My Newsletter',
    url: 'https://newsletter.example.com',
  },
  email: {
    from: {
      email: 'hello@example.com',
      name: 'My Newsletter',
    },
  },
});
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines.

## License

MIT
