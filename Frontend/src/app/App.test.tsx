import { act, render, screen } from '@testing-library/react';

/** The language is read when the app loads, so load it fresh each time. */
async function startApp() {
  vi.resetModules();
  const { i18n, i18nReady } = await import('./i18n');
  const { App } = await import('./App');
  await i18nReady;
  render(<App />);
  return i18n;
}

const heading = (name: string) => screen.findByRole('heading', { name });

describe('language', () => {
  beforeEach(() => localStorage.clear());

  it('starts in English, whatever the browser prefers', async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('bg-BG');
    await startApp();
    expect(await heading('Finance App')).toBeVisible();
    expect(document.documentElement.lang).toBe('en');
    // Nobody chose it, so nothing is saved.
    expect(localStorage.getItem('language')).toBeNull();
  });

  it('switches at once and remembers the choice', async () => {
    const i18n = await startApp();
    await act(() => i18n.changeLanguage('bg'));
    expect(await heading('Моите финанси')).toBeVisible();
    expect(document.documentElement.lang).toBe('bg');
    expect(localStorage.getItem('language')).toBe('bg');
  });

  it('starts in the saved language', async () => {
    localStorage.setItem('language', 'bg');
    await startApp();
    expect(await heading('Моите финанси')).toBeVisible();
    expect(document.documentElement.lang).toBe('bg');
  });

  it('starts in English when the saved value is damaged', async () => {
    localStorage.setItem('language', 'nonsense');
    await startApp();
    expect(await heading('Finance App')).toBeVisible();
  });
});
