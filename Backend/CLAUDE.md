# Finance App: Backend

Personal finance API for daily expenses, savings and, later, investments.
It starts with two users, each with their own separate data, and may serve more people later. Nothing is shared between users for now.

**Status:** phases 1 to 4 are built. Progress is tracked in `docs/PLAN.md`. Follow the build order below. Update this file when a decision, command or convention changes.

## Stack

- Node 26 LTS, TypeScript strict, ESM, pnpm
- NestJS 12 with Vitest and oxlint (the ESM defaults from `nest new`)
- PostgreSQL 18+ in Docker Compose
- **Prisma 7** with the `@prisma/adapter-pg` driver adapter
- Zod 4 for all validation (requests, responses, env)
- `openid-client` 6 for Google sign-in
- `@nestjs/swagger`, `nestjs-pino`, `helmet`, `@nestjs/throttler`
- Testcontainers for tests that need a database

Do not add `class-validator`, `class-transformer`, Passport, Redis, CQRS or a second ORM. Ask before adding any other runtime dependency.

### Version notes

- Install Prisma as `prisma@7`, `@prisma/client@7` and `@prisma/adapter-pg@7`, and pin exact versions. A plain `prisma` install can pull in Prisma 8, which has a different query API.
- Prisma 7: the generator is `prisma-client`, the client is generated into `src/generated/prisma` (gitignored), and the database URL lives in the Prisma config file, not in `schema.prisma`.
- Import Prisma from `src/generated/prisma/client.js`, never from `@prisma/client`.
- ESM: relative imports need the `.js` extension, even in `.ts` files. Use `import.meta.dirname`, not `__dirname`.
- If your knowledge of NestJS 12 or Prisma 7 is uncertain, check the official docs instead of guessing.

## Commands

Create these scripts in phase 1 and keep the names stable.

| Command | Purpose |
|---|---|
| `docker compose up -d` | Start Postgres |
| `pnpm start:dev` | Run the API in watch mode |
| `pnpm db:migrate` | `prisma migrate dev`, then `prisma generate` |
| `pnpm db:generate` | Generate the Prisma client, for example after a fresh clone |
| `pnpm db:seed` | Seed currencies from `prisma/seed.sql`; safe to run again |
| `pnpm lint` / `pnpm typecheck` | oxlint / `tsc --noEmit` |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | API tests on real Postgres |

Before calling a task done, run lint, typecheck, `test` and `test:e2e`.

## Architecture

Modular monolith: one Nest app, one database, one folder per feature.

```
prisma/
  schema.prisma
  migrations/
  seed.sql
src/
  main.ts
  app.module.ts
  config/            # Zod env schema, validated at startup
  database/          # PrismaModule, PrismaService
  generated/prisma/  # generated, never edit
  common/            # money helpers, error filter, pagination
  modules/
    auth/            # Google sign-in, sessions
    users/           # profile, base currency, language, theme
    accounts/
    categories/
    transactions/    # income, expenses, transfers
    currencies/      # currencies, fixed rates, conversion
    reports/         # read-only
    budgets/         # monthly budget per category
    investments/     # phase 6
test/                # e2e tests and helpers
```

Files in a module: `x.module.ts`, `x.controller.ts`, `x.service.ts`, `x.repository.ts`, `x.schemas.ts`, `x.service.spec.ts`.

- **Controller:** HTTP and validation only. No business rules.
- **Service:** business rules. Owns database transactions through `PrismaService.$transaction` and passes `tx` to repositories.
- **Repository:** the only layer that runs queries. Returns plain domain objects, not Prisma types.
- A module uses another module's exported service, never its repository or tables. Only `reports` may read across tables, and it never writes.
- Keep calculations (conversion, balances) in pure functions so they can be unit tested.

## Data model

| Table | Main fields |
|---|---|
| `users` | google_sub (unique), email, display_name, base_currency (default EUR), language (`en`, `bg`), theme (`system`, `light`, `dark`) |
| `sessions` | user_id, token_hash, expires_at |
| `currencies` | code, name, minor_unit (EUR 2, JPY 0) |
| `accounts` | user_id, name, type, currency, archived_at |
| `categories` | user_id, name, kind (`income`, `expense`), default_key (unique per user), icon, parent_id, archived_at |
| `transfers` | user_id |
| `transactions` | account_id, category_id, transfer_id, kind, amount_minor, occurred_on, note, original_amount_minor, original_currency |
| `budgets` | user_id, category_id (unique), amount_minor, currency |

- Transactions have no `user_id`; they belong to the user who owns their account.
- Account types: `general`, `cash`, `bank`, `savings`, `investment`.
- Transaction kinds: `income`, `expense`, `transfer`, `adjustment`.
- IDs are UUIDv7: `@default(uuid(7)) @db.Uuid`.
- Prisma models are PascalCase with camelCase fields, mapped to snake_case with `@map` and `@@map`.
- Accounts and categories are archived, never deleted. Archived ones take no new transactions, but their old ones stay editable.
- Fixed after creation: an account's currency, and the kind of a category or transaction.
- A budget is one standing amount per expense category, the same for every month. Subcategories count towards the budget of their parent.
- `default_key` marks a category every user starts with, so the frontend can translate its name. Renaming the category clears it.
- Categories nest one level deep, and a subcategory has the kind of its parent. Archiving a category archives its subcategories.
- `LedgerService` in the `transactions` module gives `accounts` its balances and opening balances, so the two modules don't import each other in a circle.

## Money rules

These are the most important rules in the project.

1. **Never use floating point for money.** Store amounts as `BigInt` minor units (cents) in `*_minor` columns. `Int` is too small for some currencies.
2. The API sends and receives `amountMinor` as an integer number plus a currency code. Convert `BigInt` to `number` in the repository and reject values outside the safe integer range.
3. Take the number of decimals from `currencies.minor_unit`. Never assume 100.
4. Amounts are signed. Income is positive and expenses are negative. A refund is a positive `expense` in its original category, so it reduces spending.
5. A transaction is always in its account's currency. For a purchase abroad, also fill `original_amount_minor` and `original_currency`.
6. **Savings are transfers, not expenses.** A transfer is exactly two transactions sharing a `transfer_id`, written in one database transaction, and also edited and deleted together.
7. In a same-currency transfer the two amounts sum to zero. In a cross-currency transfer the user gives both amounts. A bank fee is a separate expense.
8. Income and expenses always have a category. Transfers and adjustments have no category and never count as income or spending.
9. In reports, savings are the net transfers into `savings` and `investment` accounts.
10. Balances are always calculated as `SUM(amount_minor)`, never stored. An opening balance is an `adjustment` transaction. It is created with the account, and corrected or deleted through `/transactions/:id`.
11. `occurred_on` is a calendar day (`@db.Date`) and `YYYY-MM-DD` in the API. Never convert it through a local timezone.

## Currencies

- Seed EUR, USD, GBP, CHF and BGN. Adding a currency means adding a seed row and its rate in `RATES_PER_EUR`.
- The app is used in EUR for now, so exchange rates are fixed in code: `RATES_PER_EUR` in `currencies/conversion.ts`, the ECB rates of 2026-12-29. There is no rates table, daily job or rates API. Don't add them without asking.
- BGN is for records from before 2026. Its official fixed rate is 1 EUR = 1.95583 BGN.
- Write rates as decimal strings, and calculate with `Prisma.Decimal`.
- `GET /transactions/daily-totals` uses the same rules as the reports, so `ReportsService` calculates it.
- Convert through EUR with `convertAmount`. If a currency has no rate, return an error instead of guessing.
- Reports convert each transaction at the fixed rate, whatever its date, round half away from zero to the target currency, then sum. Balances use the same rate.
- Crypto and shares are investment instruments, not currencies.

## Access and privacy

- All data is personal. A user can only see and change their own accounts, categories, transactions, transfers and reports.
- Take `userId` from the session, never from the request body or URL.
- Every repository method that touches user data takes `userId` as its first argument and filters by it.
- Before writing, check that every referenced id (account, category, both sides of a transfer) belongs to the same user.
- Return 404, not 403, for data the user doesn't own.
- Shared savings may come later, probably as an `account_members` table. Don't build it now. To keep it easy to add, put the "which accounts can this user access" filter in one function in the `accounts` module and use it everywhere, including `reports`.

## Auth and security

- Google is the only way to sign in. No passwords, and no dev-only login endpoint.
- Use the OpenID Connect authorization code flow on the server with `openid-client`, with PKCE, `state` and `nonce`. Let the library validate the ID token.
- Request only the `openid email profile` scopes. Don't store Google access or refresh tokens; they aren't needed after sign-in.
- Identify users by Google's `sub` claim, never by email, because an email can change.
- Only emails in the `ALLOWED_EMAILS` env variable may sign in, and `email_verified` must be true. Check this at every sign-in. Without it, anyone with a Google account could get in.
- On first sign-in, create the user and their default categories in one database transaction.
- After sign-in, use our own session: a random token in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` in production. Store only the token's hash. No JWTs.
- Keep `state`, `nonce` and the PKCE verifier in a short-lived `HttpOnly` cookie and clear it in the callback. Redirect only to the configured frontend URL.
- Endpoints: `GET /api/v1/auth/google`, `GET /api/v1/auth/google/callback`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`.
- Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `ALLOWED_EMAILS`, `FRONTEND_URL`.
- State-changing requests must pass an `Origin` check.
- Every route needs a session unless it has `@Public()`. Get the user with `@CurrentSession()`.
- Sessions last 30 days, without renewal. A refused account redirects to `FRONTEND_URL/sign-in?error=not_allowed`, any other failure to `?error=sign_in_failed`.
- Rate limit the auth endpoints.
- Never log tokens, cookies, amounts or notes.
- Never commit `.env`. Keep `.env.example` up to date.

## API conventions

- REST under `/api/v1`, plural nouns, camelCase JSON.
- Validate input with `@Body({ schema })`, `@Query({ schema })` and `@Param('id', { schema })`. Register `StandardSchemaValidationPipe` globally; without it the schemas are not enforced.
- Define response schemas too, with `@ResponseSchema(schema)`. It sets `@SerializeOptions({ schema })` and documents the response in OpenAPI.
- Infer types with `z.infer`. Don't write a matching interface by hand.
- Generate OpenAPI from the same Zod schemas. The frontend client is generated from it.
- `X-Timezone` holds the user's IANA time zone (UTC when missing). Get the user's today with `@Today()`, and never write a date after it (`date_in_future`). The date is checked only when it is set or changed.
- Lists use cursor pagination. Transactions sort by `occurred_on` descending, then `id` descending.
- All errors have one shape: `{ code, message, details? }`. Services throw `DomainError` and a global filter maps them to HTTP. Never expose Prisma errors.

## Database

- Change the schema only through migrations. Never use `prisma db push`, and never edit a migration that has been applied.
- Put rules Prisma can't express, such as check constraints, in SQL: run `prisma migrate dev --create-only`, edit the file, then apply it.
- If Prisma asks to reset a database, stop and ask first.
- Index foreign keys, and `(account_id, occurred_on)` on `transactions`.
- For report aggregates, use `$queryRaw` tagged templates. Never use `$queryRawUnsafe`.

## Testing

- Unit test money, conversion and transfer logic, including rounding, zero-decimal currencies and missing rates.
- E2E tests run on real Postgres through Testcontainers. Don't mock Prisma.
- Every endpoint that reads or changes user data needs a test proving that another user can't reach it: 404 for single items, missing from lists and report totals.
- E2E tests don't call Google. A test helper creates a user and session directly in the database. Test the callback with a fake OpenID provider: valid sign-in, email not allowed, unverified email, wrong `state`.
- A bug fix starts with a failing test.

## Build order

Finish and test one phase before starting the next. Don't build later phases early.

1. Project setup, config, Docker, Prisma, logging, error filter, CI, Google sign-in, sessions
2. Currencies, accounts, categories, income and expenses
3. Transfers and currency conversion at fixed rates
4. Reports (monthly totals, by category, net worth) and budgets
5. Recurring transactions and CSV import
6. Investments (personal, like everything else): `instruments`, `trades` and `prices`, linked to an `investment` account. Quantities and prices use `Decimal`, not minor units.
7. Shared savings, if still wanted

## Working style

- Keep changes small and within the current phase.
- Prefer simple code. Add an abstraction only when a second real use appears.
- Ask before changing the money rules, the access rules or the architecture.
