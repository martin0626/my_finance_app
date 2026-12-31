import { screen } from '@testing-library/react';
import { http } from 'msw';
import { TODAY, transactions } from '../../../test/fakeApi';
import { apiError, apiUrl, server, startFakeApi } from '../../../test/server';
import { openApp } from './openApp';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
});
afterEach(() => vi.useRealTimers());

const button = (name: string | RegExp) => screen.findByRole('button', { name });

it('opens with today', async () => {
  await openApp('/');
  expect(await screen.findByText('€35.80')).toBeVisible();
  expect(screen.getByText('spent today')).toBeVisible();
  // The design's own total for December.
  expect(screen.getByText('€1,258.70')).toBeVisible();
  expect(screen.getByText('spent in December')).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'Wednesday 30 December' }),
  ).toBeVisible();
  const rows = await screen.findAllByRole('button', {
    name: /Eating out|Groceries/,
  });
  expect(rows.map((row) => row.textContent)).toEqual([
    'SupermarketGroceries€23.40',
    'LunchEating out€9.80',
    'CoffeeEating out€2.60',
  ]);
});

it('says the amount of each day, and makes the largest coin for the largest', async () => {
  await openApp('/');
  const largest = await button('15 December, €142.00 spent');
  expect(largest.firstChild).toHaveStyle({ '--amount': '1' });
  expect(await button('12 December, nothing spent')).toBeEnabled();
  expect(await button('31 December, not yet')).toBeDisabled();
});

it('shows another day, with income that is not counted as spending', async () => {
  const { user, location } = await openApp('/');
  await user.click(await button('28 December, €43.65 spent'));
  expect(screen.getByText('spent on 28 December')).toBeVisible();
  expect(location()).toBe('/?day=2026-12-28');
  expect(await button(/^Salary ?Income ?\+€2,100\.00$/)).toBeVisible();
  expect(screen.getByText('€43.65')).toBeVisible();
});

it('opens an earlier month whole, and a pressed day toggles', async () => {
  const { user, location } = await openApp('/');
  await user.click(await button('Previous month'));
  expect(location()).toBe('/?month=2026-11');
  expect(await screen.findByText('€739.30')).toBeVisible();
  expect(
    screen.getByRole('heading', { name: 'All of November' }),
  ).toBeVisible();
  expect(await screen.findByText('29 November, Eating out')).toBeVisible();

  const day = await button(/^14 November/);
  await user.click(day);
  expect(screen.getByText('spent on 14 November')).toBeVisible();
  await user.click(day);
  expect(location()).toBe('/?month=2026-11');
  await user.click(await button('Next month'));
  expect(location()).toBe('/');
  expect(await button('Next month')).toBeDisabled();
});

it.each([
  ['/', '/?entry=new'],
  ['/?day=2026-12-05', '/?day=2026-12-05&entry=new&date=2026-12-05'],
  // No day is selected: the last one of the month.
  ['/?month=2026-11', '/?month=2026-11&entry=new&date=2026-11-30'],
])('adds an expense to the day of %s', async (address, expected) => {
  const { user, location } = await openApp(address);
  const [add] = await screen.findAllByRole('button', { name: 'Add expense' });
  if (!add) throw new Error('No button');
  await user.click(add);
  expect(location()).toBe(expected);
});

it.each([
  '?month=2027-05',
  '?month=nonsense',
  '?day=2026-12-31',
  '?day=2026-02-30',
])('ignores the bad link %s', async (search) => {
  await openApp(`/${search}`);
  expect(await screen.findByText('spent today')).toBeVisible();
});

it('says what to do on an empty day and in an empty month', async () => {
  const { user } = await openApp('/?month=2026-10');
  expect(await screen.findByText(/^Nothing in October yet/)).toBeVisible();
  await user.click(await button('5 October, nothing spent'));
  expect(await screen.findByText(/^Nothing spent this day/)).toBeVisible();
});

it('leaves out money moved between accounts', async () => {
  const [first] = transactions;
  if (!first) throw new Error('No transactions');
  startFakeApi({
    transactions: [
      {
        ...first,
        occurredOn: TODAY,
        kind: 'transfer',
        categoryId: null,
        note: 'To savings',
      },
    ],
  });
  await openApp('/');
  expect(await screen.findByText(/^Nothing spent this day/)).toBeVisible();
});

it('says what went wrong, and tries again', async () => {
  server.use(
    http.get(apiUrl('/transactions'), () => apiError(400, 'something')),
  );
  const { user } = await openApp('/');
  expect(await screen.findByRole('alert')).toBeVisible();
  server.resetHandlers();
  await user.click(await button('Try again'));
  expect(await screen.findByText('Supermarket')).toBeVisible();
});
