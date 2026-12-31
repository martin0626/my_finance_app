import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

const texts = {
  en: {
    add: 'Add expense',
    category: 'Groceries',
    save: 'Save €12.50',
    total: '€48.30',
    undo: 'Undo',
    point: 'Decimal point',
    income: 'Income',
  },
  bg: {
    add: 'Нов разход',
    category: 'Храна',
    save: 'Запази 12,50 €',
    total: '48,30 €',
    undo: 'Отмени',
    point: 'Десетичен знак',
    income: 'Приход',
  },
};

for (const look of looks) {
  test(`adds an expense and undoes it in ${look.theme} and ${look.language}`, async ({
    page,
  }, { project }) => {
    const text = texts[look.language];
    await mockApi(page, look);
    await page.goto('/');
    await page.getByRole('button', { name: text.add, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(
      dialog.getByRole('button', { name: text.category }),
    ).toBeVisible();
    await expectGoodPage(page);

    if (project.name === 'phone')
      for (const key of ['1', '2', text.point, '5'])
        await dialog.getByRole('button', { name: key, exact: true }).click();
    else await page.keyboard.type('12.5');
    await dialog.getByRole('button', { name: text.category }).click();
    await expectGoodPage(page);
    await dialog.getByRole('button', { name: text.save }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText(text.total)).toBeVisible();
    await expectGoodPage(page);
    await page.getByRole('button', { name: text.undo }).click();
    await expect(page.getByText(text.total)).toBeHidden();
  });

  test(`edits with another day in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    await mockApi(page, look);
    await page.goto('/');
    await page.getByRole('button', { name: /^Lunch/ }).click();
    const dialog = page.getByRole('dialog').first();
    await dialog.getByRole('button', { name: /30.*2026/ }).click();
    // The calendar opens over the form.
    await expect(page.getByRole('dialog')).toHaveCount(2);
    await expectGoodPage(page);
    await expect(page.locator('[data-day="2026-12-30"]').last()).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await dialog.getByRole('textbox').last().press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL('/?day=2026-12-29');
    await expect(page.getByRole('button', { name: /^Lunch/ })).toBeVisible();
  });
}

test('Save and the keypad stay in reach with many categories', async ({
  page,
}, { project }) => {
  test.skip(project.name === 'computer', 'only matters with touch');
  const { categories } = await import('../test/fakeApi.ts');
  await mockApi(
    page,
    { theme: 'light', language: 'en' },
    {
      categories: Array.from({ length: 4 }, (_, copy) =>
        categories.map((category) => ({
          ...category,
          id: category.id.replace('01990000', `0199000${copy}`),
        })),
      ).flat(),
    },
  );
  await page.goto('/?entry=new');
  const save = page.getByRole('button', { name: 'Enter an amount' });
  await expect(save).toBeInViewport({ ratio: 1 });
  if (project.name === 'phone')
    await expect(
      page.getByRole('button', { name: '1', exact: true }),
    ).toBeInViewport();
});

test('the form works at 320 px and at the exact breakpoints', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'computer', 'sets its own sizes');
  await mockApi(page, { theme: 'light', language: 'bg' });
  await page.goto('/?entry=new');
  for (const width of [320, 599, 600, 1023, 1024]) {
    await page.setViewportSize({ width, height: 500 });
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectGoodPage(page);
  }
});

test('shows the whole date at 320 px', async ({ page }, { project }) => {
  test.skip(project.name !== 'phone', 'sets its own size');
  await page.setViewportSize({ width: 320, height: 640 });
  await mockApi(page, { theme: 'light', language: 'bg' });
  await page.goto('/?entry=new');
  const date = page.getByText('30.12.2026 г.', { exact: true });
  await expect(date).toBeVisible();
  const cutOff = await date.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(cutOff).toBe(0);
  await expectGoodPage(page);
});
