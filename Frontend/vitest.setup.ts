import '@testing-library/jest-dom/vitest';
import { server } from './test/server';

// Right away, not in beforeAll: the API client keeps the `fetch` it finds when it
// loads. A request that no test expects is a mistake.
server.listen({ onUnhandledFrame: 'error' });

afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// jsdom has no matchMedia. Tests that care about it stub their own.
window.matchMedia ??= (media) =>
  Object.assign(new EventTarget(), {
    media,
    matches: false,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  });

// Components show real texts. Loaded here because only main.tsx may import `app`.
const { i18n, i18nReady } = await import('./src/app/i18n');
await i18nReady;

afterEach(async () => {
  localStorage.clear();
  if (i18n.language !== 'en') await i18n.changeLanguage('en');
});
