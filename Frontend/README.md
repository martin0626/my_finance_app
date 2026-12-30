# Finance App: Frontend

The web app for daily expenses and savings. `CLAUDE.md` holds the architecture and conventions, `docs/PLAN.md` the build order.

## Start

Needs Node 26 and pnpm. Start the backend first (see `../Backend`), then:

```
pnpm install
pnpm dev
```

Open http://localhost:5173. Requests to `/api` go to the backend on port 3000.
