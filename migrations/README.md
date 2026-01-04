# Database Migrations

This directory contains D1 database migrations for EdgePost.

## Running Migrations

### Development (Local)

```bash
wrangler d1 execute edgepost-db --local --file=./migrations/0001_initial.sql
```

### Production

```bash
wrangler d1 execute edgepost-db --file=./migrations/0001_initial.sql
```

## Creating New Migrations

1. Create a new file with the naming convention: `XXXX_description.sql`
2. Add your SQL statements
3. Run the migration using wrangler commands above

## Schema Overview

- **subscribers**: Newsletter subscribers with status tracking
- **lists**: Subscriber lists for segmentation
- **subscriber_lists**: Many-to-many relationship between subscribers and lists
- **campaigns**: Email campaigns with content and status
- **sends**: Individual email sends with delivery/engagement tracking
- **clicks**: Link click tracking for analytics
- **users**: Admin users for dashboard access
- **auth_tokens**: Session tokens, magic links, and API keys
- **settings**: Key-value store for application settings
