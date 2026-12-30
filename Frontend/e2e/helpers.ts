import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface Look {
  theme: 'light' | 'dark';
  language: 'en' | 'bg';
}

export const looks: Look[] = [
  { theme: 'light', language: 'en' },
  { theme: 'dark', language: 'en' },
  { theme: 'light', language: 'bg' },
  { theme: 'dark', language: 'bg' },
];

/** Stands in for the backend: a signed-in user whose profile can change. */
export async function mockApi(page: Page, look: Look): Promise<void> {
  let isSignedIn = true;
  let user = {
    id: '01990000-0000-7000-8000-000000000001',
    email: 'maria@example.com',
    displayName: 'Maria Petrova',
    baseCurrency: 'EUR',
    ...look,
  };
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const call = `${request.method()} ${new URL(request.url()).pathname}`;
    if (call === 'POST /api/v1/auth/logout') {
      isSignedIn = false;
      return route.fulfill({ status: 204 });
    }
    if (!isSignedIn) {
      return route.fulfill({
        status: 401,
        json: { code: 'unauthenticated', message: 'Sign in first' },
      });
    }
    if (call === 'PATCH /api/v1/users/me') {
      user = { ...user, ...request.postDataJSON() };
      return route.fulfill({ json: user });
    }
    if (call === 'GET /api/v1/auth/me') return route.fulfill({ json: user });
    return route.fulfill({
      status: 404,
      json: { code: 'not_found', message: `No mock for ${call}` },
    });
  });
}

/** Nobody is signed in. The device remembers a look from before. */
export async function mockSignedOut(page: Page, look: Look): Promise<void> {
  await page.addInitScript(({ theme, language }) => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('language', language);
  }, look);
  await page.route('**/api/v1/**', (route) =>
    route.fulfill({
      status: 401,
      json: { code: 'unauthenticated', message: 'Sign in first' },
    }),
  );
}

/** What every page must get right, whatever is on it. */
export async function expectGoodPage(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const sideways = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(sideways, 'the page scrolls sideways').toBe(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]),
  ).toEqual([]);
}
