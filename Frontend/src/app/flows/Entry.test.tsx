import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import {
  accounts,
  categories,
  TODAY,
  transactions,
} from '../../../test/fakeApi';
import { apiError, apiUrl, server, startFakeApi } from '../../../test/server';
import { openApp } from './openApp';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const [card, cash] = accounts;
const idOf = (key: string) =>
  categories.find(({ defaultKey }) => defaultKey === key)?.id;
const noted = (note: string) => {
  const found = transactions.find((item) => item.note === note);
  if (!found) throw new Error(`No ${note}`);
  return found;
};

async function openForm(address = '/?entry=new', name = 'Add expense') {
  const app = await openApp(address);
  const form = within(await screen.findByRole('dialog', { name }));
  await form.findByRole('textbox', { name: 'Amount' });
  const press = (button: string | RegExp) =>
    app.user.click(form.getByRole('button', { name: button }));
  return { ...app, form, press };
}

const closed = () =>
  waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

describe('adding', () => {
  it('says what is missing, saves, and can be undone', async () => {
    const { requests } = startFakeApi();
    const { user, form, press, location } = await openForm();
    const amount = form.getByRole('textbox', { name: 'Amount' });
    expect(amount).toHaveFocus();
    expect(
      form.getByRole('button', { name: 'Enter an amount' }),
    ).toBeDisabled();
    await user.type(amount, '12,5');
    expect(
      form.getByRole('button', { name: 'Pick a category' }),
    ).toBeDisabled();
    await press('Groceries');
    await user.type(form.getByRole('textbox', { name: 'Note' }), 'Bread');
    await user.selectOptions(form.getByLabelText('Account'), 'Cash');
    await press('Save €12.50');
    await closed();

    expect(location()).toBe('/');
    expect(requests).toEqual([
      expect.objectContaining({
        method: 'POST',
        body: {
          kind: 'expense',
          accountId: cash?.id,
          categoryId: idOf('groceries'),
          amountMinor: -1250,
          occurredOn: TODAY,
          note: 'Bread',
        },
      }),
    ]);
    expect(await screen.findByText('€48.30')).toBeVisible();
    expect(screen.getByText('Saved €12.50 to Groceries')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('€35.80')).toBeVisible();
    expect(screen.queryByText('Bread')).not.toBeInTheDocument();
  });

  it('saves income above zero, with its own categories', async () => {
    const { requests } = startFakeApi();
    const { user, press } = await openForm();
    await press('Groceries');
    await press('Income');
    const form = within(screen.getByRole('dialog', { name: 'Add income' }));
    expect(form.queryByRole('button', { name: 'Groceries' })).toBeNull();
    await user.type(form.getByRole('textbox', { name: 'Amount' }), '100');
    // The category of an expense is not kept.
    expect(form.getByRole('button', { name: 'Pick a category' })).toBeVisible();
    await user.click(form.getByRole('button', { name: 'Gift' }));
    await user.click(form.getByRole('button', { name: 'Save €100.00' }));
    await closed();
    expect(requests[0]?.body).toMatchObject({
      kind: 'income',
      amountMinor: 10_000,
      categoryId: idOf('gift'),
    });
  });

  it('names an earlier day, and Home then shows it', async () => {
    const { user, form, press, location } = await openForm(
      '/?month=2026-11&entry=new&date=2026-11-30',
    );
    await user.type(form.getByRole('textbox', { name: 'Amount' }), '20');
    await press('Transport');
    await press('Save €20.00 on 30 November');
    await closed();
    expect(location()).toBe('/?day=2026-11-30');
    expect(await screen.findByText('€20.00')).toBeVisible();
  });

  it('stays on another page after saving', async () => {
    const { user, form, press, location } = await openForm(
      '/savings?entry=new&date=2026-12-01',
    );
    await user.type(form.getByRole('textbox', { name: 'Amount' }), '3');
    await press('Health');
    await press(/^Save/);
    await closed();
    expect(location()).toBe('/savings');
  });

  it('fills in a frequent expense without saving it', async () => {
    const { requests } = startFakeApi();
    const { form } = await openForm();
    const chip = await form.findByRole('button', { name: 'Lunch €9.80' });
    act(() => chip.click());
    expect(form.getByRole('textbox', { name: 'Amount' })).toHaveValue('9.80');
    expect(form.getByRole('textbox', { name: 'Note' })).toHaveValue('Lunch');
    expect(form.getByRole('button', { name: 'Eating out' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(form.getByRole('button', { name: 'Save €9.80' })).toBeEnabled();
    expect(requests).toEqual([]);
  });

  it('starts with the account used last', async () => {
    if (!cash) throw new Error('No account');
    localStorage.setItem('lastAccount', cash.id);
    const { form } = await openForm();
    expect(form.getByLabelText('Account')).toHaveValue(cash.id);
  });

  it('starts with another account when the last one is gone', async () => {
    localStorage.setItem('lastAccount', 'from-another-user');
    const { form } = await openForm();
    expect(form.getByLabelText('Account')).toHaveValue(card?.id);
  });

  it('saves once on a double tap, and keeps what was typed when it fails', async () => {
    let tries = 0;
    server.use(
      http.post(apiUrl('/transactions'), async () => {
        tries += 1;
        await delay(20);
        return apiError(409, 'account_archived');
      }),
    );
    const { user, form, press, location } = await openForm();
    await user.type(form.getByRole('textbox', { name: 'Amount' }), '7');
    await press('Health');
    const save = form.getByRole('button', { name: 'Save €7.00' });
    act(() => {
      save.click();
      save.click();
    });
    expect(await form.findByRole('alert')).toHaveTextContent(
      'This account is archived. Pick another one.',
    );
    expect(tries).toBe(1);
    expect(form.getByRole('textbox', { name: 'Amount' })).toHaveValue('7');
    expect(location()).toBe('/?entry=new');
    await press('Save €7.00');
    await waitFor(() => expect(tries).toBe(2));
  });

  it('sends someone without a usable account to add one', async () => {
    startFakeApi({
      accounts: accounts.map((account) => ({ ...account, archived: true })),
    });
    const { user, location } = await openApp('/?entry=new');
    await user.click(
      await screen.findByRole('link', { name: 'Open Accounts' }),
    );
    await waitFor(() => expect(location()).toBe('/settings/accounts'));
  });
});

describe('closing', () => {
  it('gives the focus back to the row that opened it', async () => {
    const { user } = await openApp('/');
    const row = await screen.findByRole('button', { name: /^Lunch/ });
    await user.click(row);
    await screen.findByRole('textbox', { name: 'Amount' });
    await user.keyboard('{Escape}');
    await closed();
    await waitFor(() => expect(row).toHaveFocus());
  });

  it('asks when something is typed, however it is closed', async () => {
    const app = await openApp('/activity');
    const { user, location, router } = app;
    const [add] = await screen.findAllByRole('button', { name: 'Add expense' });
    if (!add) throw new Error('No button');
    await user.click(add);
    const amount = await screen.findByRole('textbox', { name: 'Amount' });
    await user.type(amount, '5');
    const question = () =>
      screen.findByRole('alertdialog', { name: 'Close without saving?' });
    const stay = async () => {
      await question();
      await user.click(screen.getByRole('button', { name: 'Keep editing' }));
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(location()).toBe('/activity?entry=new');
      expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveValue('5');
    };

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await stay();
    await user.keyboard('{Escape}');
    await stay();
    await act(() => router.navigate(-1));
    await stay();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await question();
    await user.click(
      screen.getByRole('button', { name: 'Close without saving' }),
    );
    await closed();
    expect(location()).toBe('/activity');
  });

  it('does not ask when nothing changed', async () => {
    const { press } = await openForm();
    await press('Close');
    await closed();
  });
});

describe('editing', () => {
  const lunch = noted('Lunch');
  const address = `/?day=${lunch.occurredOn}&entry=${lunch.id}`;

  it('sends only what changed, and can be undone', async () => {
    const { requests } = startFakeApi();
    const { user, form, press } = await openForm(address, 'Edit expense');
    const amount = form.getByRole('textbox', { name: 'Amount' });
    expect(amount).toHaveValue('9.80');
    expect(form.queryByRole('button', { name: 'Income' })).toBeNull();
    await user.clear(amount);
    await user.type(amount, '10');
    await user.clear(form.getByRole('textbox', { name: 'Note' }));
    await press('Save €10.00 on 3 November');
    await closed();
    await user.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests.map(({ body }) => body)).toEqual([
      { amountMinor: -1000, note: null },
      { amountMinor: -980, note: 'Lunch' },
    ]);
  });

  it('keeps a refund above zero', async () => {
    const { requests } = startFakeApi({
      transactions: [{ ...lunch, amountMinor: 500 }],
    });
    const { user, form, press } = await openForm(address, 'Edit expense');
    const amount = form.getByRole('textbox', { name: 'Amount' });
    await user.clear(amount);
    await user.type(amount, '6');
    await press(/^Save €6\.00/);
    await closed();
    expect(requests[0]?.body).toEqual({ amountMinor: 600 });
  });

  it('deletes, and undo brings everything back', async () => {
    const { requests } = startFakeApi();
    const phoneCase = noted('Phone case');
    const { user, press } = await openForm(
      `/?day=2026-12-29&entry=${phoneCase.id}`,
      'Edit expense',
    );
    await press('Delete');
    await closed();
    expect(
      await screen.findByText('Deleted €12.05 from Shopping'),
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByText('Phone case')).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Phone case')).toBeVisible();
    expect(requests[1]).toMatchObject({
      method: 'POST',
      body: { original: phoneCase.original, amountMinor: -1205 },
    });
  });

  it('explains a transaction that no longer exists', async () => {
    await openApp('/?entry=01990000-0000-7000-8003-999999999999');
    const dialog = within(await screen.findByRole('dialog'));
    expect(await dialog.findByRole('alert')).toBeVisible();
    expect(dialog.getByRole('button', { name: 'Try again' })).toBeVisible();
  });
});

describe('on a phone', () => {
  it('types the amount with its own keypad', async () => {
    vi.stubGlobal('matchMedia', (media: string) =>
      Object.assign(new EventTarget(), { matches: media.includes('width') }),
    );
    const { form, press } = await openForm();
    const amount = form.getByRole('textbox', { name: 'Amount' });
    // So the phone's keyboard stays closed.
    expect(amount).toHaveAttribute('inputmode', 'none');
    expect(amount).not.toHaveFocus();
    for (const key of ['1', '2', 'Decimal point', '5', '9'])
      await press(new RegExp(`^${key}$`));
    await press('Delete the last digit');
    expect(amount).toHaveValue('12.5');
  });
});
