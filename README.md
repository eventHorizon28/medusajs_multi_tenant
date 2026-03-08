# ShopWhat Backend (Medusa)

Medusa backend for ShopWhat with store-scoped middleware and store-link integrations.

## Prerequisites

- Node.js 20+
- PostgreSQL
- npm

## Environment Setup

1. Copy env template:

```bash
cp .env.template .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.template .env
```

2. Update `.env` values (especially `DATABASE_URL` and Medusa auth settings).

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Run database migrations:

```bash
npm run db:migrate
```

3. (Optional) Seed data:

```bash
npm run seed
```

4. Start development server:

```bash
npm run dev
```

Server runs on `http://localhost:9000` by default.

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:migrate` - Run database migrations
- `npm run seed` - Seed development data
- `npm run test` - Run default integration test
- `npm run test:store-links` - Run store-link integration tests
- `npm run test:store-links:e2e` - Reset test DB, seed, and run store-link tests

## Testing

Primary integration coverage:

- `integration-tests/http/store-context/store-linked-endpoints.spec.ts`

## Notes

- Store scoping is configured in `src/api/middlewares.ts` and link modules in `src/links/*`.
- We intentionally avoid RLS in this codebase. Medusa relies on PostgreSQL connection pooling, and session-based RLS context can become brittle as connection counts grow and pooled sessions are reused.

## Troubleshooting

- If the product create dialog appears blank in Admin, go to Store Settings and configure defaults (sales channel, currency, region, etc.).
## Store Header Requirements

Requests to `/store/*` must include both headers:

- `x-store-id`
- `x-publishable-api-key`

This is required to keep store data isolated. If `x-store-id` is missing, the request is treated as invalid.

For artifact creation flows (admin or store APIs), presence of the store header ensures the created artifact is linked with the correct `store_id` in the corresponding link table.

