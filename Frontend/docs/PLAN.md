# Finance App Frontend: Implementation Plan

Read `CLAUDE.md` first. It holds the architecture, module rules and conventions. This file says what to build and in what order. If the two conflict, stop and ask.

## How to work

- Work on one phase at a time. Before each phase, show a short plan: files, components, endpoints used and open questions. Wait for my OK.
- Before a phase, check that the backend has everything listed for it in [Backend changes](#backend-changes). If something is missing, tell me and don't work around it.
- Write tests and both languages together with the code.
- After each step, run the checks from `CLAUDE.md`, tick the step off here and make one commit.
- At the end of a phase, stop. Tell me what was built, how to try it by hand and anything that differs from the plan. Don't start the next phase until I say so.

| Frontend phase | What you get | Needs backend phase |
|---|---|---|
| 1. Foundation | Sign in, navigation on all screen sizes, theme button, languages, settings | 1 |
| 2. Daily expenses | Home, Add expense, Activity, app on the home screen | 2 |
| 3. Savings and currencies | Savings tab, moving money, foreign purchases | 3 |
| 4. Month | Month tab with budgets | 4 |
| 5. Polish | Offline entry, speed, full accessibility check | 4 |

---

## Phase 1: Foundation

- [x] **1.1 Scaffold.** Vite React TypeScript template with pnpm, without overwriting `CLAUDE.md` and `PLAN.md`. Add the `@/` alias, the `/api` dev proxy to `http://localhost:3000`, the scripts from `CLAUDE.md`, and `.gitignore`.
- [x] **1.2 Code checks.** oxlint, stylelint (`stylelint-config-standard-scss`), Prettier and dependency-cruiser with the config in [Appendix C](#appendix-c-checks). Prove that the module rules work: add a forbidden import, see it fail, remove it.
- [x] **1.3 Sass and colours.** `sass-embedded` 1.x and the files in `shared/styles` from [Appendix A](#appendix-a-sass-and-colours). Add the reset, focus outline and safe areas to `global.scss`, and the Onest font from `@fontsource-variable/onest`. Prove that it works: use a wrong colour name, then remove a colour from one theme, and see the build stop both times.
- [x] **1.4 Theme.** `public/theme-init.js` loaded in `<head>`, and `shared/theme` with a `useTheme` hook: `system`, `light`, `dark`. It follows the phone live when set to `system`, and also updates `<meta name="theme-color">`.
- [x] **1.5 Languages.** i18next as in [Appendix B](#appendix-b-languages), typed keys, `<html lang>`, the formatters in `shared/lib/format`, and the test that both languages have the same keys.
- [x] **1.6 Shared UI.** `Button`, `IconButton`, `ThemeButton`, `LanguageSwitch`, `SegmentedControl`, `Overlay` (full screen on phones, a centred 560 px window from 600 px), `Toast` with an action, `TextField`, `Select`, `Skeleton`, `EmptyState`, `ErrorState`, icons as inline SVG with `currentColor`.
- [x] **1.7 API.** `openapi-fetch` client, `ApiError`, 401 handling, `X-Timezone` header, TanStack Query setup, and `api:types`:
  ```
  pnpm --package=openapi-typescript@7.13.0 --package=typescript@5.9 dlx openapi-typescript http://localhost:3000/api/docs-json -o src/shared/api/schema.d.ts
  ```
- [x] **1.8 App shell.** React Router with `shared/routing` and lazy pages from [Appendix D](#appendix-d-routing), signed-in layout route, `TabBar` for phone and tablet (Home, Activity, plus button, Month, Savings), `Sidebar` for computers (Add expense, the four pages, theme button, Settings), a place for the `entry` overlay, error page and not-found page. Tabs that aren't built yet show a simple "Coming soon" page inside their own module.
- [x] **1.9 `auth` module.** Sign-in page from the design, with `ThemeButton` and `LanguageSwitch` at the top. Two columns on computers. Show a clear message for `/sign-in?error=not_allowed`.
- [x] **1.10 `settings` module.** Name and email, theme (System, Light, Dark), language (English, Български), sign out. Opened with the profile button, or from the sidebar on computers.
- [x] **1.11 CI.** GitHub Actions running all checks, the build and Playwright.

**Done when:** I can sign in with Google on a phone, tablet and computer and see the right navigation on each, switch theme and language on the sign-in page and in Settings, reload without a flash of the wrong theme, and both choices are still there on another device after signing in.

## Phase 2: Daily expenses

- [x] **2.1 Entities.** `account`, `category` (with `CategoryIcon` and translated default names), `transaction`, `currency`. Money and date helpers with unit tests.
- [x] **2.2 First-time setup.** A new user has no accounts, so Home asks them to create the first one: name, type (bank or cash) and optional opening balance. In Settings, add managing accounts and categories.
- [x] **2.3 `MonthGrid` in `shared/ui`.** Month calendar, weeks start on Monday, 5 or 6 rows, keyboard support. It takes a function that draws each day, so Home uses it for coins and the date picker uses it for plain days.
- [x] **2.4 `home` module.** See [Home](#home).
- [x] **2.5 `entry` module.** See [Add expense](#add-expense). It opens over the current page with `useEntry`. Editing and deleting use the same screen, opened by tapping a transaction in Home or Activity.
- [x] **2.6 `activity` module.** See [Activity](#activity).
- [x] **2.7 Install on the phone.** `vite-plugin-pwa` with manifest, icons for iOS and Android, and an "Update available" toast. The service worker stores the app's files only, never API responses, and must ignore `/api` (`navigateFallbackDenylist: [/^\/api\//]`), otherwise Google sign-in breaks.

**Done when:** from the home screen icon I can add an expense in under 10 seconds, add one to last month, find it in Activity, edit it, delete it and undo, in both languages and themes. On a computer I can do the same with only the keyboard.

## Phase 3: Savings and currencies

- [ ] **3.1 `savings` module.** See [Savings](#savings).
- [ ] **3.2 Move money.** `Overlay` with from, to, amount and date. For two currencies, ask for both amounts. Edit and delete always change both sides.
- [ ] **3.3 Foreign purchases.** Show the currency selector in Add expense, with the converted amount from the backend, which the user can correct to match their bank.
- [ ] **3.4 Transfers in Activity.** Shown once, not twice, plus the Transfers filter.

**Done when:** moving money to savings changes the goal but not my spending, and a purchase in dollars shows both amounts.

## Phase 4: Month

- [ ] **4.1 `month` module.** See [Month](#month).
- [ ] **4.2 Budgets.** Set, change and remove a monthly budget per category in an `Overlay`.
- [ ] **4.3** Tapping a category opens Activity filtered by that category and month.

**Done when:** every number matches the backend's report, and earlier months work with the arrows.

## Phase 5: Polish

- [ ] **5.1 Offline entry.** Expenses added offline are kept on the device, shown as "Waiting to sync" and sent once when online. Plan this with me first; it needs a client-generated ID so that nothing is saved twice.
- [ ] **5.2 Speed.** First load at most 180 kB of gzipped JavaScript, with a check in CI.
- [ ] **5.3 Full check.** Screen reader, keyboard, 320 px width, 200 % zoom, tablet turned sideways, large text and reduced motion, in both languages and themes.

**Later, plan with me first:** recurring transactions, CSV import, investments (a new `investments` module), shared savings.

---

## Screens

The design has every screen for phone, tablet and computer, in dark and light. Put the exported images in `docs/design/phone`, `docs/design/tablet` and `docs/design/computer`, and match them. These differences are intended:

| In the design | Build instead |
|---|---|
| Browser date field | Our own date button and `MonthGrid` in an `Overlay`, because the browser's field ignores the app's language |
| Month arrows on the Month page do nothing | They work as on Home |
| EN and БГ on the sign-in page do nothing | They switch the language |

### Screen sizes

| | Phone, below 600 px | Tablet, 600 to 1023 px | Computer, from 1024 px |
|---|---|---|---|
| Navigation | Tab bar | Tab bar, centred | Sidebar, 248 px |
| Content width | Full | 640 px, centred | Up to 1120 px |
| Home | Calendar, then the list | Same, larger, with the month's total | Calendar panel left, the day's list right |
| Add expense | Full screen, own keypad | Window, normal keyboard | Window, normal keyboard |
| Activity | Two-line rows | Two-line rows | One-line rows with category and account columns |
| Month | Summary, then categories | Same, larger | Summary panel left, categories right |
| Savings | Goals below each other | Goals side by side | Goal panels side by side, then recent moves in columns |
| Settings | One column | One column | One column, 560 px |
| Sign in | One column | One column, 480 px | Text left, coins right |

A tablet turned sideways is usually 1024 px or wider, so it gets the computer layout.

The addresses live in `shared/routing/paths.ts`.

| Page | URL |
|---|---|
| Home | `/?month=2026-11&day=2026-11-14` |
| Activity | `/activity?type=spending&category=…&month=…&q=…` |
| Month | `/month?month=2026-11` |
| Savings | `/savings` |
| Settings | `/settings` |
| Sign in | `/sign-in` |
| Add expense, over any page | `?entry=new&date=2026-11-14` |
| Edit, over any page | `?entry=` and the transaction's id |

### Home

- **Header:** previous month, month and year, next month (disabled in the current month). On phone and tablet also the theme and profile buttons; on computers they are in the sidebar.
- From 600 px, the month's total is shown on the right when a day is selected.
- **Total:** large amount. Today: "spent today". Another day: "spent on 14 November". No day selected: "spent in November".
- **Coins:** each day with spending is a coin, and more spending means a bigger coin. The component sets `--amount` to `√(day / largest day of the month)`, and CSS turns it into a size for each screen: 22 to 42 px on phones, 34 to 70 px on tablets, 36 to 76 px on computers. No spending: only the number. Future days are faint and disabled.
- The selected day uses `color('accent')`, other days use `color('coin')`. The screen reader label includes date and amount.
- The current month opens with today selected. An earlier month opens with no day selected and lists the whole month, newest first. Tapping the selected day in an earlier month clears the selection.
- **Plus button:** opens Add expense with the selected day. With no day selected in an earlier month, it uses that month's last day.
- **On computers:** the day's list has a heading with the full date and an "Add to this day" button, which opens Add expense with that date.
- **After saving:** on Home, go to the month and day of the new expense. On other pages, stay there. Always show a toast with Undo.

### Add expense

- From top to bottom: close button and Expense/Income switch, amount, three frequent expenses, categories, date and account, note, keypad, save button.
- **Phones:** our own keypad. The amount field uses `inputmode="none"`, so the phone's keyboard doesn't open as well. **From 600 px:** no keypad; the amount field has focus and uses `inputmode="decimal"`. The decimal key shows `.` or `,` by language and is hidden for currencies without decimals.
- Frequent expenses fill in the amount, category, account and note. They don't save by themselves.
- The account defaults to the last one used.
- The save button says what's missing ("Enter an amount", "Pick a category"), then "Save €20.00". If the date isn't today, it includes the day: "Save €20.00 on 14 November".
- Keep what was typed if saving fails. Prevent saving twice by double tapping.
- Closing with typed data asks first. Escape and the back button work like the close button.

### Activity

- Search, filters (All, Spending, Income, Transfers) and a list grouped by day, with the day's spending in the header. Load more while scrolling.
- Wait 300 ms after typing before searching. Search and filters are in the URL.
- A foreign purchase shows "paid $14.00" under the name, or next to it on computers.
- On computers a row is one line with columns for name, category, account and amount. It is the same list with the same markup, laid out with CSS grid.

### Month

- Header with arrows, amount left or over budget, spent of budget, income, moved to savings.
- One row per category: spent, bar, budget, and left or over. Over budget uses `color('over-budget')` and the words "€28.55 over".
- Categories without a budget show only the amount. With no budgets at all, show the total spent and a button to set the first one.

### Savings

- Total saved, then one coin per goal that fills up from the bottom, with saved, target and the monthly amount needed. A finished goal is full and says so.
- "Move money", "New goal" and recent moves. If there is no savings account yet, creating a goal also creates the account.

### Bulgarian words to use

| English | Bulgarian | English | Bulgarian |
|---|---|---|---|
| Home | Начало | Groceries | Храна |
| Activity | Движения | Eating out | Заведения |
| Month | Месец | Transport | Транспорт |
| Savings | Спестявания | Home and bills | Дом и сметки |
| Settings | Настройки | Shopping | Покупки |
| Expense / Income | Разход / Приход | Health | Здраве |
| Account | Сметка | Salary | Заплата |
| Category | Категория | Gift | Подарък |
| Note | Бележка | Other income | Други приходи |
| Budget | Бюджет | Save | Запази |
| Goal | Цел | Undo | Отмени |
| Move money | Прехвърли | Search | Търсене |
| Light / Dark | Светла / Тъмна | System | Системна |
| Sign out | Изход | spent today | похарчени днес |

I'll check the Bulgarian texts myself at the end of each phase. List any you aren't sure about.

---

## Backend changes

The design needs these. Numbers 1 to 6 and 10 are done. Number 7 was dropped: the app only creates accounts in the user's base currency.

| # | Backend phase | Change |
|---|---|---|
| 1 | 1 | `users.language` (`en`, `bg`; default `en`) and `users.theme` (`system`, `light`, `dark`; default `system`). Return both in `GET /auth/me` and allow changing them with `PATCH /users/me`. |
| 2 | 1 | When sign-in is refused, redirect to `FRONTEND_URL/sign-in?error=not_allowed`. |
| 3 | 1 | Read the `X-Timezone` header and use it to decide what "today" is. Reject future dates. |
| 4 | 2 | `categories.default_key` (such as `groceries`; empty for the user's own) and `categories.icon`. Clear `default_key` when the user renames the category. |
| 5 | 2 | `GET /transactions/daily-totals?month=YYYY-MM`: spending per day and for the month, in the base currency. Transfers and income don't count. |
| 6 | 2 | `GET /transactions/frequent?limit=3`: the most repeated expenses of the last 60 days, with amount, category, account and note. |
| 7 | 2 | Allow accounts only in the user's base currency until phase 3 adds exchange rates, so totals are never wrong. |
| 8 | 3 | Creating a transaction with `originalAmountMinor` and `originalCurrency` but no `amountMinor` lets the backend convert it. Add `GET /exchange-rates?date=&from=&to=` for the preview. |
| 9 | 3 | An option for the transaction list to return a transfer once, with the names of both accounts. |
| 10 | 2 | `GET /transactions?search=&searchCategoryId=`: transactions whose note contains the text or whose category is one of the given ones. The app finds the categories itself, because it knows their translated names. |

In production, serve the frontend and the API from the same domain, with `/api` forwarded to the backend. Then the session cookie works without extra setup.

---

## Appendix A: Sass and colours

All files are in `src/shared/styles/`. The colours come from the design. Sass turns each one into a CSS variable for each theme.

`_colors.scss`:

```scss
// The only file that may contain colour values.
@use 'sass:list';
@use 'sass:map';

$light: (
  // Backgrounds
  'bg': #ffffff,
  'surface': #f8f1eb,
  'control': #f3eae3,
  'line': #e8ddd4,
  'field-border': #8f8479,

  // Text
  'text': #1d1a17,
  'text-soft': #5f554d,
  'text-muted': #665c53,
  'text-faint': #776c62,
  'amount-empty': #7d7268,

  // Orange
  'accent': #d97757,
  'on-accent': #1d1a17,
  'accent-text': #ad4726,
  'accent-tint': #fbe1d6,

  // Coins
  'coin': #f2c0ab,
  'on-coin': #1d1a17,

  // Status
  'over-budget': #8a3517,
  'toast': #1d1a17,
  'on-toast': #f5efe8,
  'toast-action': #d97757,

  // Google button: stays white in both themes
  'google': #ffffff,
  'on-google': #1d1a17,
  'google-border': #8f8479,

  // Behind dialogs
  'scrim': #1d1a1780,
);
$dark: (
  // Backgrounds
  'bg': #1d1a17,
  'surface': #2b2622,
  'control': #352f2a,
  'line': #3d3630,
  'field-border': #7d7268,

  // Text
  'text': #f5efe8,
  'text-soft': #cfc4b8,
  'text-muted': #b3a99e,
  'text-faint': #a0958a,
  'amount-empty': #8f8479,

  // Orange
  'accent': #d97757,
  'on-accent': #1d1a17,
  'accent-text': #d97757,
  'accent-tint': #4a3026,

  // Coins
  'coin': #7a4534,
  'on-coin': #f5efe8,

  // Status
  'over-budget': #f3c26b,
  'toast': #f5efe8,
  'on-toast': #1d1a17,
  'toast-action': #9c4326,

  // Google button: stays white in both themes
  'google': #ffffff,
  'on-google': #1d1a17,
  'google-border': #ffffff,

  // Behind dialogs
  'scrim': #000000a6,
);

// Stops the build if a colour is missing in one theme.
@each $name in list.join(map.keys($light), map.keys($dark)) {
  @if not map.has-key($light, $name) or not map.has-key($dark, $name) {
    @error 'Colour "#{$name}" must be in both $light and $dark.';
  }
}

// color('text') becomes var(--color-text). Stops the build if the name is wrong.
@function color($name) {
  @if not map.has-key($light, $name) {
    @error 'Unknown colour "#{$name}".';
  }

  @return var(--color-#{$name});
}

// Used once per theme, in global.scss.
@mixin theme($colors) {
  @each $name, $value in $colors {
    --color-#{$name}: #{$value};
  }
}
```

`_typography.scss`:

```scss
@use 'sass:list';
@use 'sass:map';
@use 'sass:math';

// name: (font size in px, line height in px, weight)
$text-styles: (
  'amount-entry': (60, 64, 600),
  'amount-large': (54, 60, 600),
  'amount': (40, 46, 600),
  'title': (28, 34, 600),
  'heading': (19, 25, 600),
  'body': (16, 22, 400),
  'body-strong': (16, 22, 600),
  'small': (13, 18, 400),
  'caption': (12, 16, 500),
);

// Sizes are in rem, so they follow the phone's text size setting.
@mixin text($name) {
  @if not map.has-key($text-styles, $name) {
    @error 'Unknown text style "#{$name}".';
  }

  $style: map.get($text-styles, $name);
  $size: list.nth($style, 1);

  font-size: math.div($size, 16) * 1rem;
  font-weight: list.nth($style, 3);
  line-height: math.div(list.nth($style, 2), $size);
}
```

`_layout.scss`:

```scss
// Phone is the default. Below 600px: phone. 600px to 1023px: tablet. From 1024px: computer.
$tablet: 600px;
$desktop: 1024px;
$sidebar-width: 248px;
$tablet-content-width: 640px;
$desktop-content-width: 1120px;
$dialog-width: 560px;
$touch-target: 44px;

// space(4) is 16px.
@function space($steps) {
  @return $steps * 4px;
}

@mixin from($width) {
  @media (width >= $width) {
    @content;
  }
}

// Only for devices with a mouse, so a tap on a phone doesn't leave a hover style behind.
@mixin hover {
  @media (hover: hover) {
    &:hover {
      @content;
    }
  }
}

@mixin reduced-motion {
  @media (prefers-reduced-motion: reduce) {
    @content;
  }
}

@mixin button-reset {
  min-width: $touch-target;
  min-height: $touch-target;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
```

`_index.scss`:

```scss
@forward 'colors';
@forward 'layout';
@forward 'typography';
```

`global.scss`, imported once in `main.tsx`:

```scss
@use 'colors' as *;

:root,
[data-theme='light'] {
  color-scheme: light;

  @include theme($light);
}

[data-theme='dark'] {
  color-scheme: dark;

  @include theme($dark);
}
```

`src/app/shell/AppShell.module.scss`, which switches between the tab bar and the sidebar:

```scss
@use '@/shared/styles' as *;

.shell {
  display: grid;
  grid-template-areas: 'content' 'tabs';
  grid-template-rows: 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  min-height: 100dvh;

  @include from($desktop) {
    grid-template-areas: 'sidebar content';
    grid-template-rows: 1fr;
    grid-template-columns: $sidebar-width minmax(0, 1fr);
  }
}

.sidebar {
  display: none;
  grid-area: sidebar;
  background: color('surface');

  @include from($desktop) {
    display: flex;
  }
}

.tabs {
  grid-area: tabs;

  @include from($desktop) {
    display: none;
  }
}

.content {
  grid-area: content;
}
```

Write grid rows and columns as separate properties. In the short form `grid-template: … / …`, Sass reads the slash as a division and breaks the layout.

`src/modules/home/components/Coin.module.scss`, as an example of one component for all sizes:

```scss
@use '@/shared/styles' as *;

// --amount goes from 0 to 1 and is set by the component.
.coin {
  --smallest: 22px;
  --growth: 20px;

  width: calc(var(--smallest) + var(--amount) * var(--growth));
  aspect-ratio: 1;
  border-radius: 50%;
  background: color('coin');
  color: color('on-coin');

  @include from($tablet) {
    --smallest: 34px;
    --growth: 36px;
  }

  @include from($desktop) {
    --smallest: 36px;
    --growth: 40px;
  }
}
```

How a component uses it:

```scss
@use '@/shared/styles' as *;

.title {
  @include text('title');

  padding: space(4);
  color: color('text');

  @include from($tablet) {
    padding: space(6);
  }
}
```

`public/theme-init.js`, loaded in `<head>` with `<script src="/theme-init.js"></script>`:

```js
(function () {
  var choice = 'system';
  try { choice = localStorage.getItem('theme') || 'system'; } catch {}
  var dark = choice === 'dark' || (choice !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
```

## Appendix B: Languages

Texts load per module and language, only when needed. The namespace is the module's folder name. `src/app/i18n.ts`:

```ts
import i18n, { type BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';

const files = import.meta.glob<{ default: Record<string, string> }>([
  '/src/shared/i18n/*.json',
  '/src/modules/*/i18n/*.json',
]);

const backend: BackendModule = {
  type: 'backend',
  init() {},
  read(language, namespace, done) {
    const path = namespace === 'common'
      ? `/src/shared/i18n/${language}.json`
      : `/src/modules/${namespace}/i18n/${language}.json`;
    const load = files[path];
    if (!load) return done(new Error(`Missing translations: ${path}`), null);
    load().then((file) => done(null, file.default), (error) => done(error, null));
  },
};

const readLanguage = () => {
  try { return localStorage.getItem('language') === 'bg' ? 'bg' : 'en'; } catch { return 'en'; }
};

export const i18nReady = i18n.use(backend).use(initReactI18next).init({
  lng: readLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'bg'],
  ns: ['common'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});
export { i18n };
```

Type every namespace in `src/app/i18next.d.ts`, so that a wrong key fails `pnpm typecheck`:

```ts
import type common from '@/shared/i18n/en.json';
import type home from '@/modules/home/i18n/en.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: { common: typeof common; home: typeof home /* one line per module */ };
  }
}
```

After sign-in, the language and theme in the user's profile win over the ones on the device. A change is applied at once, saved on the device and sent to the backend.

## Appendix C: Checks

`.dependency-cruiser.cjs`:

```js
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    { name: 'modules-are-isolated', severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/([^/]+)/', pathNot: '^src/modules/$1/' } },
    { name: 'module-public-api', severity: 'error',
      from: { pathNot: '^src/modules/' },
      to: { path: '^src/modules/[^/]+/', pathNot: '^src/modules/[^/]+/(index\\.ts|i18n/[a-z]+\\.json)$' } },
    { name: 'entities-public-api', severity: 'error',
      from: { pathNot: '^src/entities/' },
      to: { path: '^src/entities/[^/]+/', pathNot: '^src/entities/[^/]+/index\\.ts$' } },
    { name: 'entities-look-down', severity: 'error',
      from: { path: '^src/entities/' }, to: { path: '^src/(app|modules)/' } },
    { name: 'shared-looks-at-nothing', severity: 'error',
      from: { path: '^src/shared/' }, to: { path: '^src/(app|modules|entities)/' } },
    { name: 'only-main-imports-app', severity: 'error',
      from: { pathNot: '^src/(app/|main\\.tsx$)' }, to: { path: '^src/app/' } },
  ],
  options: { doNotFollow: { path: 'node_modules' }, tsPreCompilationDeps: true, tsConfig: { fileName: 'tsconfig.app.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js', '.json'] } },
};
```

`.stylelintrc.json`:

```json
{
  "extends": "stylelint-config-standard-scss",
  "rules": {
    "selector-class-pattern": null,
    "max-nesting-depth": 2,
    "declaration-block-no-redundant-longhand-properties": null,
    "at-rule-disallowed-list": ["import", "extend"],
    "color-no-hex": true,
    "color-hex-length": "long",
    "color-named": "never",
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla", "oklch", "oklab", "lab", "lch", "hwb"],
    "declaration-property-value-disallowed-list": { "/.*/": ["/var\\(--color-/"] }
  },
  "overrides": [{ "files": ["src/shared/styles/_colors.scss"], "rules": { "color-no-hex": null } }]
}
```

## Appendix D: Routing

`src/shared/routing/paths.ts`:

```ts
type Search = Record<string, string | undefined>;

const withSearch = (path: string, search: Search = {}) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value) params.set(key, value);
  const query = params.toString();
  return query ? `${path}?${query}` : path;
};

// Patterns for the router. Nothing else in the app may contain a path.
export const routes = {
  home: '/',
  activity: '/activity',
  month: '/month',
  savings: '/savings',
  settings: '/settings',
  signIn: '/sign-in',
} as const;

// Links for pages and components.
export const paths = {
  home: (search?: { month?: string; day?: string }) => withSearch(routes.home, search),
  activity: (search?: { type?: string; category?: string; month?: string; q?: string }) => withSearch(routes.activity, search),
  month: (search?: { month?: string }) => withSearch(routes.month, search),
  savings: () => routes.savings,
  settings: () => routes.settings,
  signIn: (search?: { returnTo?: string }) => withSearch(routes.signIn, search),
};
```

`src/shared/routing/useSearch.ts`:

```ts
import { useSearchParams } from 'react-router';
import type { z } from 'zod';

// Every field in the schema needs .optional().catch(undefined), so a bad link never breaks the page.
export function useSearch<Schema extends z.ZodType<Record<string, string | undefined>>>(schema: Schema) {
  const [params, setParams] = useSearchParams();
  const search = schema.parse(Object.fromEntries(params)) as z.output<Schema>;

  const setSearch = (changes: Partial<z.output<Schema>>, options?: { replace?: boolean }) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (typeof value === 'string' && value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, options);

  return [search, setSearch] as const;
}
```

`src/shared/routing/useEntry.ts`:

```ts
import { z } from 'zod';
import { useSearch } from './useSearch';

const entrySearch = z.object({
  entry: z.string().optional().catch(undefined),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
});

// Opens Add expense, or a transaction to edit, on top of any page.
// It is in the URL, so the back button closes it and the page stays underneath.
export function useEntry() {
  const [{ entry, date }, setSearch] = useSearch(entrySearch);

  return {
    entry, // undefined: closed, 'new': add, anything else: transaction id
    date,
    open: (options: { id?: string; date?: string } = {}) => setSearch({ entry: options.id ?? 'new', date: options.date }),
    close: () => setSearch({ entry: undefined, date: undefined }, { replace: true }),
  };
}
```

`src/shared/routing/index.ts`:

```ts
export { paths, routes } from './paths';
export { useEntry } from './useEntry';
export { useSearch } from './useSearch';
```

`src/modules/home/search.ts`:

```ts
import { z } from 'zod';
export const homeSearch = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional().catch(undefined),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
});
```

`src/app/router.tsx`, with one line per page:

```tsx
import { createBrowserRouter } from 'react-router';
import { routes } from '@/shared/routing';

export const router = createBrowserRouter([
  { path: routes.home, lazy: async () => ({ Component: (await import('@/modules/home')).HomePage }) },
  { path: routes.activity, lazy: async () => ({ Component: (await import('@/modules/activity')).ActivityPage }) },
]);
```
