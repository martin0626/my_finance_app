import { expect, test } from '@playwright/test';
import { expectGoodPage, looks, mockApi } from './helpers.ts';

const texts = {
  en: { today: 'Today', word: 'transport', income: 'Income', none: /^Nothing/ },
  bg: { today: 'Днес', word: 'транспорт', income: 'Приходи', none: /^Няма/ },
};

for (const look of looks) {
  test(`Activity filters and searches in ${look.theme} and ${look.language}`, async ({
    page,
  }) => {
    const text = texts[look.language];
    await mockApi(page, look);
    await page.goto('/activity');
    await expect(page.getByRole('heading', { name: text.today })).toBeVisible();
    await expectGoodPage(page);

    await page.getByRole('searchbox').fill(text.word);
    await expect(page.getByText('Supermarket')).toHaveCount(0);
    await expect(page.getByText('Train tickets')).toBeVisible();
    await page.getByRole('button', { name: text.income }).click();
    await expect(page.getByText(text.none)).toBeVisible();
    await expectGoodPage(page);
  });
}

test('Activity loads more while scrolling', async ({ page }) => {
  const { transactions } = await import('../test/fakeApi.ts');
  await mockApi(
    page,
    { theme: 'light', language: 'en' },
    {
      transactions: [0, 1, 2].flatMap((copy) =>
        transactions.map((transaction) => ({
          ...transaction,
          id: transaction.id.replace('01990000', `0199000${copy}`),
        })),
      ),
    },
  );
  await page.goto('/activity');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  const first = page.getByRole('heading', { name: 'Sunday 1 November' });
  await expect(async () => {
    await page.mouse.wheel(0, 5000);
    await expect(first).toBeVisible({ timeout: 500 });
  }).toPass();
});

test('Activity works at 320 px and at the exact breakpoints', async ({ page }, {
  project,
}) => {
  test.skip(project.name !== 'computer', 'sets its own sizes');
  await mockApi(page, { theme: 'light', language: 'bg' });
  await page.goto('/activity');
  await expect(page.getByRole('heading', { name: 'Днес' })).toBeVisible();
  for (const width of [320, 599, 600, 1023, 1024]) {
    await page.setViewportSize({ width, height: 700 });
    await expectGoodPage(page);
  }
});
