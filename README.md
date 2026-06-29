# image-dedup

## Setup

1. Copy `.env.example` to `.env` and fill in the values (JWT secret, S3 credentials, allowed origin, admin credentials, etc).
2. Start Redis and MySQL:
   ```
   docker compose up -d
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Apply database migrations (tables are no longer created automatically by docker-compose — see `migrations/`):
   ```
   npm run migrate
   ```
5. Start the API, worker, and web app:
   ```
   npm run dev
   ```

## Production

```
npm run build
npm run start:api
npm run start:worker
```

`start:api`/`start:worker` expect environment variables to be provided by the deployment platform (no `.env` file is read in production).

## Admin

- Bull Board (queue inspector): `http://localhost:3001/admin/queues` — basic auth via `ADMIN_USER`/`ADMIN_PASS`.
- Review queue (flagged uploads): `http://localhost:3000/flagged` — gated by a `session` cookie set via `/login`.
- Health check: `GET /health` on the API.
