# Finance App: Backend

Personal finance API. NestJS 12, Prisma 7, PostgreSQL 18. The rules of the
project are in [CLAUDE.md](CLAUDE.md) and the progress is in
[docs/PLAN.md](docs/PLAN.md).

## First run

Needs Node 26, pnpm and Docker.

1. `pnpm install`
2. Copy `.env.example` to `.env` and fill in `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET` and `ALLOWED_EMAILS`.
3. `docker compose up -d` starts Postgres on port 5433.
4. `pnpm db:migrate` creates the tables and the Prisma client, and
   `pnpm db:seed` adds the currencies.
5. `pnpm start:dev` runs the API on http://localhost:3000.

API docs: http://localhost:3000/api/docs (not in production).

## Google client

In the Google Cloud console, create an OAuth client of type **Web application**
with this authorized redirect URI:

    http://localhost:3000/api/v1/auth/google/callback

While the app is in testing, add everyone in `ALLOWED_EMAILS` as a test user.

## Checks

`pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm test:e2e`. The e2e tests
start their own Postgres, so Docker must be running.

Requests that change something need an `Origin` header equal to `FRONTEND_URL`.
Browsers send it. With curl, add `-H "Origin: http://localhost:5173"`.
