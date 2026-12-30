import { type ReportEntry, summarizeMonths } from './report-rules.js';

const entry = (fields: Partial<ReportEntry>): ReportEntry => ({
  kind: 'expense',
  amountMinor: -100,
  occurredOn: '2026-03-15',
  categoryId: null,
  accountType: 'bank',
  ...fields,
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
