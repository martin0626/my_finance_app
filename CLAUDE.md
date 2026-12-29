# Expense Tracker (monorepo)

Multi-user app for expenses, savings and monthly analysis.
Stage 1: auth, expenses, savings, reports. Later: investments and more.

## Layout
- `Backend`: NestJS backend
- `Frontend`: React frontend
- API contract: Zod schemas in each `Backend` module are the single source of truth. The frontend client is generated from the OpenAPI document they produce.

## Domain rules
- Money is an integer in minor units plus an ISO 4217 currency code. Never use floats.
- Never add up different currencies. Group totals by currency.
- Business dates (`spentOn`, `entryDate`) are `YYYY-MM-DD` with no time zone. Timestamps are UTC.
- A savings balance is derived from its entries, never stored or overwritten.
- Every piece of user data belongs to one user. No user may read or change another's data.

## Workflow
- TypeScript strict mode. No `any`.
- Change the Zod schema first, then the API, then regenerate the frontend client.
- Before finishing a task, run lint, type check and tests.
- Ask before adding a dependency or changing the architecture.
- Never commit secrets or `.env` files.

## Boundaries
- Create, change and delete files only inside this repository.
- Do not install global packages or change system or shell configuration.
- If a task needs something outside the repository, stop and ask.
- Do not work around a blocked action.
