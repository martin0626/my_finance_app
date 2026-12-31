import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { server, startFakeApi } from './test/server';

// Right away, not in beforeAll: the API client keeps the `fetch` it finds when it
// loads. A request that no test expects is a mistake.
server.listen({ onUnhandledFrame: 'error' });

afterEach(() => {
  server.resetHandlers();
  startFakeApi();
});
afterAll(() => server.close());

configure({ asyncUtilTimeout: 5000 });

// jsdom has no layout, so nothing scrolls.
window.scrollTo = () => {};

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
  // First take the app off the page, or it would save the reset below.
  cleanup();
  localStorage.clear();
  if (i18n.language !== 'en') await i18n.changeLanguage('en');
});
