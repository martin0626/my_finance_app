import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

const names = {
  en: ['Home', 'Activity', 'Month', 'Savings'],
  bg: ['Начало', 'Движения', 'Месец', 'Спестявания'],
};

for (const look of looks) {
  test(`every page works in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look);
    await page.goto('/');
    for (const name of names[look.language].toReversed()) {
      await page.getByRole('navigation').getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
      await expectGoodPage(page);
    }
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      look.theme,
    );
  });

  test(`Add expense opens over a page in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look);
    await page.goto('/activity');
    const add = page.getByRole('button', {
      name: look.language === 'en' ? 'Add expense' : 'Нов разход',
    });
    await add.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(add).toBeFocused();

    await add.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page).toHaveURL('/activity');
  });
}

test('shows the right navigation for the screen', async ({ page }, {
  project,
}) => {
  await mockApi(page, { theme: 'light', language: 'en' });
  await page.goto('/');
  const navigation = page.getByRole('navigation');
  // Only the visible one counts: the other is `display: none`.
  await expect(navigation).toHaveCount(1);
  const box = await navigation.boundingBox();
  const isSidebar = (box?.x ?? 0) + (box?.width ?? 0) <= 248;
  expect(isSidebar).toBe(project.name === 'computer');
});

test('works at 320 px and at the exact breakpoints', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'computer', 'sets its own sizes');
  await mockApi(page, { theme: 'light', language: 'bg' });
  await page.goto('/');
  for (const width of [320, 599, 600, 1023, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await expectGoodPage(page);
  }
});

test('a reload never flashes the wrong theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mockApi(page, { theme: 'dark', language: 'en' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // Hold back the app's own code: only theme-init.js can set the theme now.
  await page.route('**/assets/*.js', () => {});
  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
