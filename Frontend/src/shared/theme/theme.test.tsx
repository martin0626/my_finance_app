import { act, renderHook } from '@testing-library/react';
import themeInit from '../../../public/theme-init.js?raw';

/** The device's setting, which a test can change while the app runs. */
function stubDevice(isDark: boolean) {
  const query = Object.assign(new EventTarget(), { matches: isDark });
  vi.stubGlobal('matchMedia', () => query);
  return {
    turn(dark: boolean) {
      query.matches = dark;
      query.dispatchEvent(new Event('change'));
    },
  };
}

/** The theme reads the saved choice when it loads, so load it fresh each time. */
async function startApp() {
  vi.resetModules();
  const theme = await import('.');
  theme.startTheme();
  return theme;
}

const shown = () => document.documentElement.dataset.theme;

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.innerHTML = '';
    document.documentElement.removeAttribute('style');
  });

  it('follows the device live until the user picks a theme', async () => {
    const device = stubDevice(false);
    const { useTheme } = await startApp();
    const { result } = renderHook(() => useTheme());
    expect(result.current).toMatchObject({ choice: 'system', theme: 'light' });

    act(() => device.turn(true));
    expect(result.current.theme).toBe('dark');
    expect(shown()).toBe('dark');

    act(() => result.current.setChoice('light'));
    expect(result.current).toMatchObject({ choice: 'light', theme: 'light' });
    expect(shown()).toBe('light');
    act(() => device.turn(false));
    act(() => device.turn(true));
    expect(shown()).toBe('light');
  });

  it('remembers the choice', async () => {
    stubDevice(false);
    const { useTheme } = await startApp();
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setChoice('dark'));

    await startApp();
    expect(shown()).toBe('dark');
  });

  it('works when the browser blocks storage', async () => {
    stubDevice(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { useTheme } = await startApp();
    expect(shown()).toBe('dark');

    const { result } = renderHook(() => useTheme());
    act(() => result.current.setChoice('light'));
    expect(shown()).toBe('light');
  });

  it("gives the phone's status bar the page's colour", async () => {
    stubDevice(false);
    document.head.innerHTML = '<meta name="theme-color" content="" />';
    document.documentElement.style.setProperty('--color-bg', 'page-colour');
    await startApp();
    expect(document.querySelector('meta')).toHaveAttribute(
      'content',
      'page-colour',
    );
  });

  // theme-init.js runs first. If it disagreed, the page would flash.
  it.each(
    [null, 'system', 'light', 'dark', 'nonsense'].flatMap((stored) => [
      { stored, isDark: true },
      { stored, isDark: false },
    ]),
  )(
    'theme-init.js agrees for $stored on a dark=$isDark device',
    async ({ stored, isDark }) => {
      stubDevice(isDark);
      if (stored) localStorage.setItem('theme', stored);

      new Function(themeInit)();
      const first = shown();
      await startApp();
      expect(first).toMatch(/^(light|dark)$/);
      expect(shown()).toBe(first);
    },
  );
});
