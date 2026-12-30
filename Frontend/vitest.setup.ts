import '@testing-library/jest-dom/vitest';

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
