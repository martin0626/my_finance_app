import { screen } from '@testing-library/react';
import { http } from 'msw';
import { TODAY } from '../../../test/fakeApi';
import { openApp } from './openApp';
import { apiError, apiUrl, server, startFakeApi } from '../../../test/server';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
});
afterEach(() => vi.useRealTimers());

const title = () =>
  screen.findByRole('heading', { name: 'Add your first account' });

it('asks a new user for an account, and then shows Home', async () => {
  const { requests } = startFakeApi({ accounts: [], transactions: [] });
  const { user } = await openApp('/');
  await title();

  // Mistakes are named, and nothing is sent.
  const save = screen.getByRole('button', { name: 'Add account' });
  const balance = screen.getByLabelText('Balance now, in EUR (optional)');
  await user.type(balance, '12.345');
  await user.click(save);
  expect(screen.getByText('Enter a name.')).toBeVisible();
  expect(screen.getByText('Enter an amount, such as €1,250.00.')).toBeVisible();
  expect(requests).toEqual([]);

  await user.type(screen.getByLabelText('Name'), 'Wallet');
  await user.click(screen.getByRole('radio', { name: 'Cash' }));
  await user.clear(balance);
  await user.type(balance, '65,5');
  await user.click(save);

  await vi.waitFor(() =>
    expect(
      screen.queryByRole('heading', { name: 'Add your first account' }),
    ).not.toBeInTheDocument(),
  );
  expect(requests.map(({ body }) => body)).toEqual([
    {
      name: 'Wallet',
      type: 'cash',
      currency: 'EUR',
      openingBalance: { amountMinor: 6550, occurredOn: TODAY },
    },
  ]);
});

it('keeps what was typed when saving fails', async () => {
  startFakeApi({ accounts: [], transactions: [] });
  server.use(
    http.post(apiUrl('/accounts'), () => apiError(500, 'internal_error')),
  );
  const { user } = await openApp('/');
  await title();
  await user.type(screen.getByLabelText('Name'), 'Wallet');
  await user.click(screen.getByRole('button', { name: 'Add account' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong. Try again.',
  );
  expect(screen.getByLabelText('Name')).toHaveValue('Wallet');
});
