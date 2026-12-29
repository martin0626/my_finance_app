# Build plan

Read CLAUDE.md first. It holds the architecture, money rules, access rules and
conventions. This plan says what to build and in what order. If the two
conflict, stop and ask me.

## HOW TO WORK

- First save this plan as docs/PLAN.md with a checkbox per step. Tick steps off
  as you finish them, so a new session can continue.
- Work on one phase at a time. Before each phase, show me a short plan: files,
  database changes, endpoints and open questions. Wait for my OK.
- Write tests together with the code. After each step run lint, typecheck,
  test and test:e2e, then make one commit.
- At the end of a phase, stop. Tell me what was built, how to try it by hand,
  and anything that differs from the plan. Don't start the next phase until I
  say so.
- Check the official NestJS 12 and Prisma 7 docs when unsure. Don't guess APIs.
- Never ask me to paste secrets into the chat. Tell me which .env keys to fill.

## PHASE 1: FOUNDATION AND GOOGLE SIGN-IN

- [x] 1.1 Scaffold NestJS 12 (ESM, strict TypeScript, pnpm, Vitest, oxlint) in this
    repo without overwriting CLAUDE.md or docs/. Add the scripts from CLAUDE.md
    and a .gitignore that covers .env and src/generated.
- [x] 1.2 Config module with a Zod env schema. The app must refuse to start when a
    value is missing or invalid. Add .env.example.
- [ ] 1.3 Docker Compose with PostgreSQL. Prisma 7 with the pg adapter,
    PrismaService, and a first migration with users and sessions. Keep
    base_currency as a plain 3-letter code for now.
- [ ] 1.4 Shared setup: global validation pipe, response serialization, error filter,
    pino logging with redaction, helmet, rate limiting, CORS for FRONTEND_URL
    with credentials, OpenAPI at /api/docs (not in production), GET /health.
- [ ] 1.5 E2E test setup with Testcontainers, plus a helper that creates a user and
    a session.
- [ ] 1.6 Google sign-in with openid-client: start, callback, me and logout. Include
    ALLOWED_EMAILS, the session guard and the Origin check. All routes need a
    session unless marked public.
- [ ] 1.7 GitHub Actions: lint, typecheck, unit and e2e tests.

Done when: I can sign in with my Google account in the browser, /auth/me
returns my user, logout ends the session, an email that isn't on the list is
rejected, and CI passes.

## PHASE 2: DAILY EXPENSES

- [ ] 2.1 Currencies table and seed. Add the foreign key from users.base_currency.
    Money helpers with unit tests, including a zero-decimal currency.
- [ ] 2.2 Accounts: create, list, get, update, archive. Optional opening balance,
    stored as an adjustment transaction. Return the calculated balance. Put the
    "accounts this user can access" filter in one function.
- [ ] 2.3 Categories: create, list, update, archive, one level of subcategories.
    Create default categories at first sign-in, and add them for users who
    signed in during phase 1.
- [ ] 2.4 Income and expense transactions: create, get, update, delete, and a list
    with cursor pagination and filters for date range, account, category, kind
    and note text. Support refunds and the original currency amount.
- [ ] 2.5 Database check constraints for the money rules, such as the sign of income
    and no category on transfers and adjustments.

Done when: I can record a day of expenses, balances are correct, and tests
prove another user can't read or change any of it.

## PHASE 3: SAVINGS AND EXCHANGE RATES

- [ ] 3.1 Transfers: create, update and delete both sides together, for the same
    currency and across currencies. The normal transaction endpoints must not
    edit one side alone.
- [ ] 3.2 Savings goals linked to a savings account: target, optional date, progress,
    and the monthly amount needed to reach it.
- [ ] 3.3 Exchange rates: daily job, plus a backfill that goes back to the oldest
    transaction and safely runs twice. If the rate service is down, log it and
    retry later. The API must keep working.
- [ ] 3.4 Conversion service following the rounding and missing-rate rules.

Done when: moving money to savings changes both balances but not spending, and
conversion tests cover weekends, BGN and missing rates.

## PHASE 4: REPORTS AND BUDGETS

- [ ] 4.1 Monthly income, spending and savings in the user's base currency.
- [ ] 4.2 Spending by category for a date range, with subcategories rolled up.
- [ ] 4.3 Net worth now and at each month end.
- [ ] 4.4 Monthly budget per category with spent and remaining amounts. CLAUDE.md has
    no budgets table yet, so propose one before building.

Done when: category totals add up exactly to the monthly total, and transfers
never appear as spending.

## LATER: OUTLINE ONLY, PLAN WITH ME BEFORE BUILDING

- [ ] Phase 5: recurring transactions, and CSV import with preview and duplicate
         detection.
- [ ] Phase 6: investments (instruments, trades, prices, profit and loss).
- [ ] Phase 7: shared savings.
