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
