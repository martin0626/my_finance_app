import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, Suspense } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { categories, transactions } from '../../../test/fakeApi';
import { startFakeApi } from '../../../test/server';
import { type Transaction, TransactionRow } from '.';

const Address = () => <output>{useLocation().search}</output>;

const show = (row: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Suspense>{row}</Suspense>
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  );

function transactionWith(fields: Partial<Transaction>): Transaction {
  const [first] = transactions;
  if (!first) throw new Error('No transactions');
  return { ...first, ...fields };
}

const byNote = (note: string | null) => {
  const found = transactions.find((item) => item.note === note);
  if (!found) throw new Error(`No ${note}`);
  return found;
};

it('shows an expense, and opens it', async () => {
  const lunch = byNote('Lunch');
  show(<TransactionRow transaction={lunch} />);
  await userEvent.click(
    await screen.findByRole('button', { name: /^Lunch ?Eating out ?€9\.80$/ }),
  );
  expect(screen.getByText(`?entry=${lunch.id}`)).toBeInTheDocument();
});

it('shows income with a plus, and the category when there is no note', async () => {
  show(<TransactionRow transaction={byNote(null)} />);
  expect(
    await screen.findByRole('button', {
      name: /^Salary ?Income ?\+€2,100\.00$/,
    }),
  ).toBeVisible();
});

it('shows a refund as money that came in', async () => {
  show(<TransactionRow transaction={transactionWith({ amountMinor: 500 })} />);
  expect(await screen.findByText('+€5.00')).toBeVisible();
});

it('shows the day and what was paid abroad', async () => {
  show(<TransactionRow transaction={byNote('Phone case')} showDay />);
  expect(
    await screen.findByText('29 December, Shopping, paid $14.00'),
  ).toBeVisible();
});

it('shows a category the user made exactly as typed', async () => {
  const [first] = categories;
  if (!first) throw new Error('No categories');
  startFakeApi({
    categories: [{ ...first, defaultKey: null, name: 'моята заплата' }],
  });
  show(
    <TransactionRow
      transaction={transactionWith({ categoryId: first.id, note: null })}
    />,
  );
  expect(await screen.findByText('моята заплата')).toBeVisible();
});

it('does not open a transfer in the form for expenses', async () => {
  show(
    <TransactionRow
      transaction={transactionWith({ kind: 'transfer', categoryId: null })}
    />,
  );
  expect(await screen.findByText('Transfer')).toBeVisible();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
