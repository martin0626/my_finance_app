import { readStored, store } from '../lib/storage';

export const themeChoices = ['system', 'light', 'dark'] as const;

/** What the user picks. `system` follows the device. */
export type ThemeChoice = (typeof themeChoices)[number];

/** What is on screen. */
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'theme';

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

const readChoice = (): ThemeChoice => {
  const stored = readStored(STORAGE_KEY);
  return themeChoices.find((choice) => choice === stored) ?? 'system';
};

let choice = readChoice();

export const getThemeChoice = (): ThemeChoice => choice;

export function getTheme(): Theme {
  if (choice !== 'system') return choice;
  return systemDark.matches ? 'dark' : 'light';
}

export function setThemeChoice(next: ThemeChoice): void {
  choice = next;
  store(STORAGE_KEY, next);
  showTheme();
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Call once at startup. After it, the page follows the choice and the device. */
export function startTheme(): void {
  systemDark.addEventListener('change', showTheme);
  showTheme();
}

function showTheme(): void {
  const root = document.documentElement;
  root.dataset.theme = getTheme();
  // Colours the phone's status bar like the page.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      'content',
      getComputedStyle(root).getPropertyValue('--color-bg').trim(),
    );
  for (const listener of listeners) listener();
}
