import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { createFakeApi, type FakeApi, TODAY } from '../test/fakeApi.ts';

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

/**
 * Stands in for the backend: a signed-in user with the data of the design, on its
 * day. Changes stay until the test ends.
 */
export async function mockApi(
  page: Page,
  look: Look,
  data: Parameters<typeof createFakeApi>[0] = {},
): Promise<FakeApi> {
  const api = createFakeApi({ ...data, user: look });
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`));
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const { status, body } = api.handle({
      method: request.method(),
      url: request.url(),
      body: request.postDataJSON() ?? undefined,
    });
    await route.fulfill(
      body === undefined ? { status } : { status, json: body },
    );
  });
  return api;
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
  // An open window hides the page behind it, so these two can't hold then. Without
  // `aria-modal` axe only guesses that one is open.
  const isCovered = (await page.getByRole('dialog').count()) > 0;
  const rulesForWholePage = isCovered
    ? ['landmark-one-main', 'page-has-heading-one']
    : [];
  // Legacy mode only skips iframes, which this app doesn't have. The rules are the
  // same, and it takes half the time.
  const { violations } = await new AxeBuilder({ page })
    .setLegacyMode()
    .disableRules(rulesForWholePage)
    .analyze();
  expect(
    violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)]),
  ).toEqual([]);
}
