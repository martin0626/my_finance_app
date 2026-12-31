import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

const texts = {
  en: {
    first: 'Add your first account',
    name: 'Name',
    add: 'Add account',
    addCategory: 'Add category',
  },
  bg: {
    first: 'Добавете първата си сметка',
    name: 'Име',
    add: 'Добави сметка',
    addCategory: 'Добави категория',
  },
};

for (const look of looks) {
  const text = texts[look.language];

  test(`a new user adds an account in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look, { accounts: [], transactions: [] });
    await page.goto('/');
    const title = page.getByRole('heading', { name: text.first });
    await expect(title).toBeVisible();
    await page.getByRole('button', { name: text.add }).click();
    await expectGoodPage(page);
    await page.getByLabel(text.name).fill('Visa');
    // Enter saves.
    await page.getByLabel(text.name).press('Enter');
    await expect(title).toBeHidden();
  });

  test(`accounts and categories work in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look);
    for (const [address, add] of [
      ['/settings/accounts', text.add],
      ['/settings/categories', text.addCategory],
    ] as const) {
      await page.goto(address);
      const button = page.getByRole('button', { name: add });
      await expect(button).toBeVisible();
      await expectGoodPage(page);
      await button.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectGoodPage(page);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
    }
  });
}
