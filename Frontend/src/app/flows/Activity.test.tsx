import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { categories, TODAY, transactions } from '../../../test/fakeApi';
import { apiError, apiUrl, server, startFakeApi } from '../../../test/server';
import { openApp } from './openApp';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
});
afterEach(() => vi.useRealTimers());

/** The list as text: each day with its total and the names in it. */
async function days() {
  await screen.findAllByRole('heading', { level: 2 });
  return screen.getAllByRole('heading', { level: 2 }).map((title) => {
    const section = title.closest('section');
    if (!section) throw new Error('No section');
    return within(section)
      .getAllByRole('button')
      .map((row) => row.textContent)
      .length.toString()
      .concat(' ', section.querySelector('header')?.textContent ?? '');
  });
}

/** Records the query of every list request. */
function recordLists() {
  const queries: string[] = [];
  server.use(
    // Without a response, the usual one answers.
    http.get(apiUrl('/transactions'), ({ request }) => {
      queries.push(decodeURIComponent(new URL(request.url).search));
    }),
  );
  return queries;
}

it('groups by day, with what each day cost', async () => {
  await openApp('/activity');
  await screen.findByText('€35.80 spent');
  expect((await days()).slice(0, 4)).toEqual([
    '3 Today€35.80 spent',
    '3 Yesterday€62.65 spent',
    '3 Monday 28 December€43.65 spent',
    '2 Sunday 27 December€64.00 spent',
  ]);
});

it('filters, and keeps the filter in the URL', async () => {
  const { user, location } = await openApp('/activity');
  await user.click(await screen.findByRole('button', { name: 'Income' }));
  expect(location()).toBe('/activity?type=income');
  await waitFor(async () =>
    // Without a total, which would cover more than these rows.
    expect(await days()).toEqual(['1 Monday 28 December']),
  );
  await user.click(screen.getByRole('button', { name: 'All' }));
  expect(location()).toBe('/activity');
});

it('waits for a pause, then searches notes and category names', async () => {
  const queries = recordLists();
  const { user, location } = await openApp('/activity');
  await screen.findByText('Today');
  await user.type(screen.getByRole('searchbox'), 'eating');
  await waitFor(() => expect(location()).toBe('/activity?q=eating'));
  await waitFor(async () => expect((await days())[0]).toBe('2 Today'));
  const eatingOut = categories.find(
    ({ defaultKey }) => defaultKey === 'eating_out',
  );
  expect(queries).toEqual([
    '',
    `?search=eating&searchCategoryId=${eatingOut?.id}`,
  ]);
});

it('finds categories by their name in the language of the user', async () => {
  startFakeApi({ user: { language: 'bg' } });
  await openApp('/activity?q=ЗДРАВЕ');
  expect(await screen.findAllByText('Pharmacy')).not.toHaveLength(0);
  expect(screen.queryByText('Supermarket')).not.toBeInTheDocument();
});

it('follows a link that changes the search', async () => {
  const { user } = await openApp('/activity?q=coffee');
  const field = await screen.findByRole('searchbox');
  expect(field).toHaveValue('coffee');
  const [link] = screen.getAllByRole('link', { name: 'Activity' });
  if (!link) throw new Error('No link');
  await user.click(link);
  expect(field).toHaveValue('');
});

it('says when nothing matches, and when there is nothing yet', async () => {
  await openApp('/activity?q=zzz');
  expect(
    await screen.findByText(
      'Nothing matches. Try a shorter word or choose All.',
    ),
  ).toBeVisible();
});

it('tells a new user what to do', async () => {
  startFakeApi({ transactions: [] });
  await openApp('/activity');
  expect(await screen.findByText(/^Nothing here yet/)).toBeVisible();
});

it('loads more, and can try again when that fails', async () => {
  const [first] = transactions;
  if (!first) throw new Error('No transactions');
  startFakeApi({
    transactions: Array.from({ length: 60 }, (_, index) => ({
      ...first,
      id: `01990000-0000-7000-8000-${String(index).padStart(12, '0')}`,
      note: `Expense ${index}`,
    })),
  });
  const { user } = await openApp('/activity');
  const more = await screen.findByRole('button', { name: 'Load more' });
  expect(screen.queryByText('Expense 0')).not.toBeInTheDocument();

  server.use(
    http.get(apiUrl('/transactions'), () => apiError(400, 'something')),
  );
  await user.click(more);
  await screen.findByRole('alert');
  // What was there stays.
  expect(screen.getByText('Expense 59')).toBeVisible();
  server.resetHandlers();
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Expense 0')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Load more' }),
  ).not.toBeInTheDocument();
});

it('opens a transaction, and shows the change after saving', async () => {
  const { user, location } = await openApp('/activity');
  await user.click(
    await screen.findByRole('button', { name: /^Train tickets/ }),
  );
  const note = await screen.findByRole('textbox', { name: 'Note' });
  await user.clear(note);
  await user.type(note, 'Bus tickets');
  await user.click(screen.getByRole('button', { name: /^Save/ }));
  expect(await screen.findByText('Bus tickets')).toBeVisible();
  expect(location()).toBe('/activity');
});
