import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

for (const look of looks) {
  test(`Settings work in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look);
    await page.goto('/');
    await page
      .getByRole('link', {
        name: look.language === 'en' ? 'Settings' : 'Настройки',
      })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expectGoodPage(page);
  });
}

test('theme and language stay after a reload, then sign out', async ({
  page,
}) => {
  await mockApi(page, { theme: 'light', language: 'en' });
  await page.goto('/settings');
  // With the keyboard, as radio buttons work everywhere.
  await page.getByRole('radio', { name: 'Light' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('radio', { name: 'Български' }).click();
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Тъмна' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Български' })).toBeChecked();

  await page.getByRole('button', { name: 'Изход' }).click();
  await expect(page).toHaveURL('/sign-in');
  await page.goto('/settings');
  await expect(page).toHaveURL('/sign-in?returnTo=%2Fsettings');
});
