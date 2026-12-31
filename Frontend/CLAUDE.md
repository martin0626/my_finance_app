# Finance App: Frontend

Web app for daily expenses, savings and, later, investments. It is used mainly on the phone, installed on the home screen (PWA), and has its own layouts for tablets and computers. It talks to the NestJS backend in a separate repo.

**What to build and in what order:** see `PLAN.md`. Work on one phase at a time and tick off steps as you finish them. Update this file when a decision, command or convention changes.

## Stack

- React 19, TypeScript 7 strict, Vite 8, Node 26, pnpm
- React Router 8 in data mode (`createBrowserRouter`), TanStack Query for server data
- `openapi-fetch`, with types generated from the backend's OpenAPI
- i18next and react-i18next: English and Bulgarian
- Sass (`sass-embedded` 1.x) with SCSS Modules, and CSS variables for colours
- React Aria Components for dialogs, sheets, menus and other complex controls
- Zod for URL params and forms
- `vite-plugin-pwa`, `@fontsource-variable/onest`
- Vitest, Testing Library, MSW, Playwright with axe
- oxlint, stylelint, Prettier, dependency-cruiser

Do not add React Router's framework mode, TanStack Router, Tailwind, CSS-in-JS, Redux, Zustand, Axios, a date library or a ready-made component kit. Ask before adding any other runtime dependency.

## Commands

Create these scripts in phase 1 and keep the names stable.

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the app; `/api` is proxied to `http://localhost:3000` |
| `pnpm build` | `tsc -b` and `vite build` |
| `pnpm api:types` | Regenerate API types from the running backend |
| `pnpm lint` | oxlint, stylelint and Prettier check |
| `pnpm lint:modules` | Check module boundaries with dependency-cruiser |
| `pnpm format` | Format everything with Prettier |
| `pnpm typecheck` | `tsc -b` |
| `pnpm test` | Unit and component tests |
| `pnpm test:e2e` | Playwright tests |

Before calling a task done, run `lint`, `lint:modules`, `typecheck`, `test` and `build`. Run `test:e2e` at the end of each step that changes a user flow.

### Version notes

- Vite 8 supports Sass 1 only. Don't upgrade `sass-embedded` to version 2 until Vite does.
- React Router: import from `react-router`, and `RouterProvider` from `react-router/dom`. Don't install `react-router-dom`.
- `openapi-typescript` does not accept TypeScript 7. Don't install it in the project. `pnpm api:types` runs it in isolation with TypeScript 5 (see `PLAN.md`).

## Architecture

Four layers. Each layer may import only from the layers below it.

```
app  →  modules  →  entities  →  shared
```

```
public/theme-init.js      # sets the theme before first paint
src/
  main.tsx
  app/                    # router, providers, i18n setup
    shell/                # AppShell, TabBar (phone, tablet), Sidebar (computer)
  modules/                # one folder per screen
    auth/                 # sign-in
    home/                 # Home tab
    activity/             # Activity tab
    entry/                # add and edit an expense or income, opens over any page
    month/                # Month tab
    savings/              # Savings tab
    settings/             # theme, language, sign out (profile button)
  entities/               # business data used by more than one module
    account/  category/  transaction/  currency/  goal/  user/
  shared/                 # no business knowledge
    api/                  # openapi-fetch client, generated schema, error type
    routing/              # paths.ts, useSearch, useEntry
    ui/                   # Button, Overlay, Toast, MonthGrid, icons...
    lib/                  # money, dates, formatting, storage
    theme/                # theme state and hook
    i18n/                 # "common" translations: en.json, bg.json
    styles/               # colours, text styles, layout mixins, global.scss
e2e/                      # Playwright
```

### Inside a module

```
modules/activity/
  index.ts                # public: the page component only
  ActivityPage.tsx
  ActivityPage.module.scss
  search.ts               # Zod schema for the URL params, if any
  components/             # used only by this module
  hooks/
  i18n/en.json, bg.json   # this module's texts
  ActivityPage.test.tsx
```

### Module rules

- One tab is one module. A module never imports another module. If two modules need the same thing, move it to `entities` (business) or `shared` (generic).
- Outside a module, import only its `index.ts`. Outside an entity, import only its `index.ts`.
- Modules reach each other only through links from `shared/routing`, such as `<Link to={paths.activity({ month })}>`.
- Every page is lazy loaded in `app/router.tsx` with the route's `lazy` option. Never import a page there with a normal import, or lazy loading stops working.
- Deleting a module folder and its line in the router must not break any other module.
- These rules are enforced by `pnpm lint:modules`. Fix the import; never add an exception to pass the check.
- Don't create empty folders or abstractions for later. Move code to `shared` or `entities` when a second module needs it.

### Inside an entity

`queries.ts` (TanStack Query options and mutations), `types.ts` (types taken from the generated API schema), small shared components such as `CategoryIcon`, and `index.ts`.

## Routing

- `shared/routing/paths.ts` holds every address in the app: `routes` for the router and `paths` for links. **Never write a path such as `'/activity'` anywhere else**, because React Router doesn't check it for typos.
- Read and change URL params with `useSearch(schema)`. Every field in the schema has `.optional().catch(undefined)`, so a bad link never breaks a page.
- Adding and editing a transaction is not a page. `useEntry().open({ date })` opens it over the current page through the URL (`?entry=new`), and the app shell shows the `entry` module. The back button closes it.
- Don't fetch data in route loaders. TanStack Query does all fetching.
- Pages for signed-in users sit under one layout route that checks the user.

## State

| Kind of state | Where it lives |
|---|---|
| Data from the server | TanStack Query only. Never copy it into `useState`. |
| Selected month, day, filters, search | URL params, validated with Zod |
| Theme and language | `shared/theme` and i18next, saved in `localStorage` and the user's profile |
| Everything else | `useState` or `useReducer`, as close to its use as possible |

- Define queries with `queryOptions` in entities. Each entity has one object that builds its query keys.
- After adding, editing or deleting a transaction, invalidate transactions, accounts, goals and reports.
- Don't use `useEffect` to fetch data or to calculate a value from other values.

## API

- Only `shared/api` calls `fetch`. Only entities use the API client. Pages and components use entity hooks.
- Never write API types by hand and never edit `shared/api/schema.d.ts`. If the backend changed, run `pnpm api:types`.
- If an endpoint or field is missing, stop and tell me what the backend needs. Don't invent it or work around it.
- Send `X-Timezone` with the browser's timezone on every request.
- Backend errors look like `{ code, message, details? }`. Translate `code` with the `errors` texts in `common`. Never show `message` to the user.
- On 401, clear the query cache and go to `/sign-in`, keeping the page to return to.
- Auth is an `HttpOnly` cookie set by the backend. The frontend never sees, stores or sends a token. Sign-in is a full page navigation to `/api/v1/auth/google`.

## Money and dates

1. Money is always an integer in minor units (`amountMinor`) plus a currency code. **Never use floats or `parseFloat` for money.** Turn typed text into minor units by splitting the string.
2. Take the number of decimals from the currency's `minorUnit`. Never assume 100.
3. The frontend does not convert currencies or calculate balances and report totals. It shows what the backend returns.
4. Expenses are negative in the API. The user always types a positive amount; the `entry` module sets the sign.
5. Transfers to savings are never shown as spending.
6. Calendar days are `YYYY-MM-DD` strings. Never pass one to `new Date(string)`; use the helpers in `shared/lib/dates`.
7. "Today" is the user's local day. Any past day is allowed, a future day is not.
8. Show money, dates and numbers only through the formatters in `shared/lib/format`, which use `Intl` with `en-IE` or `bg-BG` and `currencyDisplay: 'narrowSymbol'`. Never build `'€' + amount`: Bulgarian writes `35,80 €`.

## Colours and themes

- **All colours are listed in `shared/styles/_colors.scss`**, in two Sass maps: `$light` and `$dark`. It is the only file that may contain a colour value. stylelint rejects colours anywhere else.
- Sass turns the maps into CSS variables (`--color-text`), which is what lets the theme change while the app is running. Never put a colour in a Sass variable such as `$accent`, because it can't change with the theme.
- In SCSS always write `color('text')`, never `var(--color-text)`. The build stops if the name is wrong.
- SVG icons use `currentColor`. Don't set colours in inline styles.
- Every colour must be in both maps. The build stops if one is missing.
- Name a colour by its purpose (`over-budget`), never by its look (`amber`).
- Components never check which theme is active. If a component needs a different colour per theme, add a colour to both maps.
- Small orange text and links use `color('accent-text')`. `color('accent')` is for backgrounds, icons and bars, because it is too light for text on white.
- Theme choice is `system` (default), `light` or `dark`. It is saved under the key `theme` and applied as `data-theme` on `<html>`.
- `public/theme-init.js` runs before the app to prevent a flash of the wrong theme. Keep its logic in step with `shared/theme`.

## Styling

- One `.module.scss` file next to each component, starting with `@use '@/shared/styles' as *;`. No global classes outside `shared/styles/global.scss`.
- Use `@use` and `@forward`. Never use `@import` or `@extend`.
- Nest at most two levels, and only for states (`&:disabled`), media queries and direct children. Don't build class names with `&-suffix`, because they can't be searched for.
- Use `text('body')` for font size, line height and weight, `space(4)` for spacing, and `from($tablet)` for wider screens. Add a new mixin only when a second component needs it.
- `_colors.scss`, `_layout.scss` and `_typography.scss` must not output any CSS themselves, because every component loads them. Only `global.scss` does.
- Use `hover` from the shared mixins for hover styles, so they never stick after a tap on a phone.
- Respect the phone's safe areas with `env(safe-area-inset-*)`. Use `dvh`, not `vh`.
- Amounts use `font-variant-numeric: tabular-nums`.
- Animate only in response to a user's action, and turn it off for `prefers-reduced-motion`.

## Screen sizes

| Size | Width | Layout |
|---|---|---|
| Phone | below 600 px | One column, tab bar at the bottom. The most important size. |
| Tablet | 600 to 1023 px | Phone layout with larger parts, content at most 640 px wide and centred, tab bar |
| Computer | from 1024 px | Sidebar instead of the tab bar, two columns where it helps, content at most 1120 px wide |

- Write styles for the phone first, then add `from($tablet)` and `from($desktop)`. Never write a pixel width in a media query.
- **One component for all sizes.** Never make separate phone and computer versions of a page. The only exceptions are `TabBar` and `Sidebar` in the app shell.
- Change the layout with CSS, not with JavaScript. `useIsPhone` is only for behaviour, such as showing the keypad.
- The text, order and features are the same on every size. Nothing is phone-only or computer-only, except the keypad.
- Everything works with a keyboard: Tab order follows the page, Escape closes overlays, Enter saves.
- It must also work at 320 px, at the exact breakpoints, on a tablet turned sideways and at 200 % zoom.

## Languages

- English is the default. Don't detect the browser's language. The user chooses, and the choice is saved under the key `language` and in their profile.
- **No visible text in components**, including `aria-label`, placeholders and error messages. Use `t()`.
- Each module has its own `i18n/en.json` and `i18n/bg.json`. Texts used by several modules go in `shared/i18n` (`common`).
- Add both languages in the same change. A test fails if their keys differ, and an unknown key is a type error.
- Use whole sentences with placeholders, such as `"spentOn": "spent on {{date}}"`. Never join pieces of text.
- Use i18next plurals (`_one`, `_other`) for counts.
- Bulgarian texts are often longer. Never give text a fixed width, and check every screen in both languages.
- Default categories have a `defaultKey` and are translated. Categories the user made or renamed are shown exactly as typed.

## Accessibility

- Use real `button`, `a`, `input` and `label` elements. Icon-only buttons need a translated `aria-label`.
- Touch targets are at least 44 × 44 px.
- Text contrast is at least 4.5:1 in both themes.
- Colour is never the only signal. Going over budget also says so in words.
- Update `<html lang>` when the language changes.
- Every page has exactly one `h1`, and focus moves to it after navigation.

## Every screen handles

Loading (skeletons shaped like the content), empty (says what to do next), error (with a retry button) and offline.

## Testing

- Unit test money parsing, date helpers, formatting in both languages and the amount keypad logic.
- Component tests use Testing Library and find elements by role and visible name. Mock the network with MSW, not hooks or modules.
- Playwright covers the main flows on a phone (390 × 844), tablet (820 × 1180) and computer (1440 × 900), in light and dark and in English and Bulgarian, with an axe accessibility check on each page.
- Playwright tests the real build with a mocked API (`e2e/helpers.ts`). On a computer it uses the installed Edge, so no browser has to be downloaded.
- Component tests share the mocked network in `test/server.ts`. A request without a mock fails the test.
- `test/fakeApi.ts` is a small backend in memory with the data of the design. Component tests (`startFakeApi`) and Playwright (`mockApi`) both use it. Its "today" is 30 December 2026.
- Tests of the whole app, such as adding an expense from Home, are in `src/app/flows`, because only `app` may import every module.
- Playwright blocks the service worker, except in `e2e/pwa.spec.ts`.
- A bug fix starts with a failing test.

## Code style

- Function components and named exports. One component per file.
- No `any`, no `as` to silence an error, no `// @ts-ignore`.
- Use the `@/` alias between layers and relative imports inside a module or entity.
- Prefer simple code. Split a component when it does more than one job, not because of its length.
- Never log amounts, notes or personal data.
- Never commit `.env`. Anything in a `VITE_` variable is public, so never put a secret there.

## Working style

- Keep changes small and within the current phase.
- When unsure about React Router 8, TanStack Query, i18next 27, Vite 8 or React Aria, check the official docs instead of guessing.
- Ask before changing the module rules, the colours or the design.
