import { expect, test } from '@playwright/test';
import { mockApi } from './helpers.ts';

test.use({ serviceWorkers: 'allow' });
test.skip(({ viewport }) => viewport?.width !== 390, 'the same on every size');

const look = { theme: 'light', language: 'en' } as const;

/** Waits until the app's files are on the device. */
const installed = () =>
  navigator.serviceWorker.ready.then(({ active }) => active?.state);

test('opens without a connection, and says so', async ({ page, context }) => {
  await mockApi(page, look);
  await page.goto('/');
  await expect(page.getByText('spent today')).toBeVisible();
  await expect.poll(() => page.evaluate(installed)).toBe('activated');

  await page.unrouteAll();
  await context.setOffline(true);
  await page.goto('/activity');
  await expect(page.getByRole('alert')).toContainText('No connection');

  await context.setOffline(false);
  await mockApi(page, look);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Train tickets')).toBeVisible();
});

test('stores no answers of the API, and leaves /api alone', async ({
  page,
}) => {
  await mockApi(page, look);
  await page.goto('/activity');
  await expect(page.getByText('Train tickets')).toBeVisible();
  await page.evaluate(installed);
  await page.reload();
  await expect(page.getByText('Train tickets')).toBeVisible();

  const stored = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const name of await caches.keys())
      for (const { url } of await (await caches.open(name)).keys())
        urls.push(new URL(url).pathname);
    return urls;
  });
  expect(stored).toContain('/index.html');
  expect(stored.filter((url) => url.startsWith('/api'))).toEqual([]);

  const signIn = await page.goto('/api/v1/auth/google');
  expect(signIn?.fromServiceWorker()).toBe(false);
  // Any other address opens the app from the device.
  const month = await page.goto('/month');
  expect(month?.fromServiceWorker()).toBe(true);
});

test('can be installed', async ({ page, request }) => {
  await mockApi(page, look);
  await page.goto('/');
  const link = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await (await request.get(link ?? '')).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/' });
  const icons = [
    ...manifest.icons.map(({ src }: { src: string }) => src),
    '/icons/apple-touch-icon.png',
  ];
  for (const icon of icons)
    expect((await request.get(icon)).headers()['content-type']).toBe(
      'image/png',
    );
});

test('updates when the user wants it, also on the first visit', async ({
  page,
}) => {
  await mockApi(page, look);
  await page.goto('/');
  await expect(page.getByText('spent today')).toBeVisible();
  await expect.poll(() => page.evaluate(installed)).toBe('activated');
  await expect(page.getByText('A new version is ready.')).toHaveCount(0);

  // Another address makes the browser treat it as a new version. Playwright can't
  // change the answer to the browser's own check for updates.
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/sw.js?new');
  });
  await expect(page.getByText('A new version is ready.')).toBeVisible();

  const reloaded = page.waitForEvent('load');
  await page.getByRole('button', { name: 'Update' }).click();
  await reloaded;
  await expect(page.getByText('spent today')).toBeVisible();
  await expect(page.getByText('A new version is ready.')).toHaveCount(0);
});
