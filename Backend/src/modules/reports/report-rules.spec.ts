import {
  type ReportEntry,
  summarizeDays,
  summarizeMonths,
  summarizeNetWorth,
  summarizeSpending,
} from './report-rules.js';

const entry = (fields: Partial<ReportEntry>): ReportEntry => ({
  kind: 'expense',
  amountMinor: -100,
  occurredOn: '2026-03-15',
  categoryId: null,
  accountType: 'bank',
  ...fields,
});

describe('summarizeDays', () => {
  it('adds up expenses less refunds, oldest day first', () => {
    expect(
      summarizeDays(
        [
          { occurredOn: '2026-03-20', amountMinor: -300 },
          { occurredOn: '2026-03-02', amountMinor: -100 },
          { occurredOn: '2026-03-20', amountMinor: 50 },
          { occurredOn: '2026-03-05', amountMinor: 70 },
          { occurredOn: '2026-03-06', kind: 'income' as const },
        ].map(entry),
      ),
    ).toEqual({
      totalMinor: 280,
      items: [
        { day: '2026-03-02', spentMinor: 100 },
        { day: '2026-03-05', spentMinor: -70 },
        { day: '2026-03-20', spentMinor: 250 },
      ],
    });
  });

  it('is empty without spending', () => {
    expect(summarizeDays([])).toEqual({ totalMinor: 0, items: [] });
  });
});

describe('summarizeMonths', () => {
  const summarize = (...entries: Partial<ReportEntry>[]) =>
    summarizeMonths(['2026-03'], entries.map(entry))[0];

  it('counts income and spending, less refunds', () => {
    expect(
      summarize(
        { kind: 'income', amountMinor: 1000 },
        { amountMinor: -300 },
        { amountMinor: 50 },
        { kind: 'adjustment', amountMinor: 9999 },
      ),
    ).toEqual({
      month: '2026-03',
      incomeMinor: 1000,
      spendingMinor: 250,
      savingsMinor: 0,
    });
  });

  it('counts only the savings side of a transfer', () => {
    const transfer = (
      accountType: ReportEntry['accountType'],
      amountMinor: number,
    ) => ({ kind: 'transfer' as const, accountType, amountMinor });
    expect(
      summarize(
        transfer('bank', -500),
        transfer('savings', 500),
        // Between two savings accounts nothing is saved.
        transfer('savings', -200),
        transfer('investment', 200),
        // Taken out again.
        transfer('savings', -100),
        transfer('cash', 100),
      ),
    ).toMatchObject({ incomeMinor: 0, spendingMinor: 0, savingsMinor: 400 });
  });

  it('keeps months without transactions, in order', () => {
    const months = ['2026-02', '2026-03', '2026-04'];
    expect(
      summarizeMonths(months, [
        entry({ occurredOn: '2026-04-01' }),
        entry({ occurredOn: '2026-02-28' }),
      ]).map(({ month, spendingMinor }) => [month, spendingMinor]),
    ).toEqual([
      ['2026-02', 100],
      ['2026-03', 0],
      ['2026-04', 100],
    ]);
  });
});

describe('summarizeSpending', () => {
  const category = (id: string, parentId: string | null = null) => ({
    id,
    parentId,
    name: id,
    kind: 'expense' as const,
    defaultKey: null,
    icon: 'tag' as const,
    archived: false,
  });
  const categories = [
    category('unused'),
    category('travel'),
    category('food'),
    category('fruit', 'food'),
    category('bread', 'food'),
  ];
  const summarize = (...spent: [string, number][]) =>
    summarizeSpending(
      categories,
      spent.map(([categoryId, amountMinor]) =>
        entry({ categoryId, amountMinor }),
      ),
    );

  it('rolls subcategories up, largest first', () => {
    const { totalMinor, items } = summarize(
      ['travel', -150],
      ['food', -100],
      ['fruit', -30],
      ['bread', -50],
      ['fruit', 10],
    );
    expect(totalMinor).toBe(320);
    expect(items).toMatchObject([
      {
        categoryId: 'food',
        totalMinor: 170,
        subcategories: [
          { categoryId: 'bread', totalMinor: 50 },
          { categoryId: 'fruit', totalMinor: 20 },
        ],
      },
      { categoryId: 'travel', totalMinor: 150, subcategories: [] },
    ]);
  });

  it('goes below zero when refunds exceed the expenses', () => {
    expect(summarize(['fruit', 40])).toMatchObject({
      totalMinor: -40,
      items: [{ categoryId: 'food', totalMinor: -40 }],
    });
  });

  it('is empty without expenses', () => {
    expect(
      summarizeSpending(categories, [
        entry({ kind: 'transfer' }),
        entry({ kind: 'income', categoryId: 'food', amountMinor: 1 }),
      ]),
    ).toEqual({ totalMinor: 0, items: [] });
  });
});

describe('summarizeNetWorth', () => {
  const change = (accountId: string, month: string, amountMinor: number) => ({
    accountId,
    currency: accountId === 'dollars' ? 'USD' : 'EUR',
    month,
    amountMinor,
  });
  // Two dollars to the euro.
  const convert = (amount: number, currency: string) =>
    currency === 'USD' ? Math.round(amount / 2) : amount;

  it('carries balances forward, from before the range and past it', () => {
    expect(
      summarizeNetWorth(
        ['2026-01', '2026-02', '2026-03'],
        [
          change('bank', '2025-06', 1000),
          change('bank', '2026-02', -300),
          change('dollars', '2026-03', 200),
          change('bank', '2026-09', 5),
        ],
        convert,
      ),
    ).toEqual({
      currentMinor: 805,
      items: [
        { month: '2026-01', netWorthMinor: 1000 },
        { month: '2026-02', netWorthMinor: 700 },
        { month: '2026-03', netWorthMinor: 800 },
      ],
    });
  });

  it('converts the balance of an account, not its changes', () => {
    const changes = ['2026-01', '2026-02', '2026-03'].map((month) =>
      change('dollars', month, 1),
    );
    expect(summarizeNetWorth([], changes, convert).currentMinor).toBe(2);
  });
});
