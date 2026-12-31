import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';

/**
 * Opens the whole app at an address, as a user does. Theme and language are read
 * when the app loads, so it loads fresh each time.
 */
export async function openApp(address: string) {
  vi.resetModules();
  const { i18nReady } = await import('../i18n');
  const { App } = await import('../App');
  const { appRoutes } = await import('../router');
  const { startTheme } = await import('@/shared/theme');
  startTheme();
  await i18nReady;
  const router = createMemoryRouter(appRoutes, { initialEntries: [address] });
  render(<App router={router} />);
  const location = () => {
    const { pathname, search } = router.state.location;
    return pathname + search;
  };
  return { user: userEvent.setup(), location, router };
}
