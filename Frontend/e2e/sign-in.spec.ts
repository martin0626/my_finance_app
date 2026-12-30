import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi, mockSignedOut } from './helpers.ts';

for (const look of looks) {
  test(`sign-in works in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockSignedOut(page, look);
    await page.goto('/sign-in');
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      look.theme,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', look.language);
    await expectGoodPage(page);

    await page.goto('/sign-in?error=not_allowed');
    await expect(page.getByRole('alert')).toBeVisible();
    await expectGoodPage(page);
  });
}

test('sign-in works at 320 px and at the exact breakpoints', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'computer', 'sets its own sizes');
  await mockSignedOut(page, { theme: 'light', language: 'bg' });
  await page.goto('/sign-in?error=not_allowed');
  for (const width of [320, 599, 600, 1023, 1024]) {
    await page.setViewportSize({ width, height: 600 });
    await expectGoodPage(page);
  }
});

test('opens the wanted page after signing in with Google', async ({ page }) => {
  await mockSignedOut(page, { theme: 'light', language: 'en' });
  await page.goto('/month?month=2026-11');
  await expect(page).toHaveURL('/sign-in?returnTo=%2Fmonth%3Fmonth%3D2026-11');

  // Google and the backend end at the home address, now with a session.
  await page.unrouteAll();
  await mockApi(page, { theme: 'light', language: 'en' });
  await page.route('**/api/v1/auth/google', (route) =>
    route.fulfill({ status: 302, headers: { location: '/' } }),
  );
  await page.getByRole('link', { name: 'Sign in with Google' }).click();
  await expect(page).toHaveURL('/month?month=2026-11');
  await expect(page.getByRole('heading', { name: 'Month' })).toBeVisible();
});
