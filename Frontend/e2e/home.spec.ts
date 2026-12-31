import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

const texts = {
  en: {
    today: 'spent today',
    previous: 'Previous month',
    row: 'Dinner for two',
  },
  bg: {
    today: 'похарчени днес',
    previous: 'Предишен месец',
    row: 'Dinner for two',
  },
};

for (const look of looks) {
  test(`Home shows days and months in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    const text = texts[look.language];
    await mockApi(page, look);
    await page.goto('/');
    await expect(page.getByText(text.today)).toBeVisible();
    await expect(page.getByText('Supermarket')).toBeVisible();
    await expectGoodPage(page);

    await page.getByRole('button', { name: text.previous }).click();
    await expect(page.getByText(text.row)).toBeVisible();
    await expectGoodPage(page);
  });
}

test('the calendar works with the keyboard', async ({ page }) => {
  await mockApi(page, { theme: 'light', language: 'en' });
  await page.goto('/');
  await page.getByRole('button', { name: /^30 December/ }).focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.getByText('spent on 24 December')).toBeVisible();
  // In a real browser the parts of a row are separate words.
  await expect(
    page.getByRole('button', { name: 'Supermarket Groceries €76.40' }),
  ).toBeVisible();
});
