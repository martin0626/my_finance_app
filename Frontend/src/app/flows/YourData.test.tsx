import { screen, waitFor, within } from '@testing-library/react';
import { accounts, categories } from '../../../test/fakeApi';
import { openApp } from './openApp';
import { startFakeApi } from '../../../test/server';

const row = (name: RegExp) => screen.findByRole('button', { name });

it('counts what is in use, and opens each page', async () => {
  startFakeApi({
    accounts: accounts.map((account, index) => ({
      ...account,
      archived: index > 0,
    })),
  });
  const { user, location } = await openApp('/settings');
  expect(
    await screen.findByRole('link', { name: /^Accounts ?1$/ }),
  ).toBeVisible();
  expect(screen.getByText('Main currency')).toBeVisible();
  await user.click(
    await screen.findByRole('link', { name: /^Categories ?9$/ }),
  );
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Categories' }),
  ).toBeVisible();
  expect(location()).toBe('/settings/categories');
});

it('adds, renames and archives an account', async () => {
  const { requests } = startFakeApi();
  const { user } = await openApp('/settings/accounts');
  expect(await row(/^Bank card ?€1,842\.50$/)).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Add account' }));
  let dialog = within(await screen.findByRole('dialog'));
  await user.type(dialog.getByLabelText('Name'), 'Second card');
  await user.click(dialog.getByRole('button', { name: 'Add account' }));

  await user.click(await row(/^Second card/));
  dialog = within(await screen.findByRole('dialog', { name: 'Edit account' }));
  await user.clear(dialog.getByLabelText('Name'));
  await user.type(dialog.getByLabelText('Name'), 'Old card');
  await user.click(dialog.getByRole('button', { name: 'Save' }));

  await user.click(await row(/^Old card/));
  dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Archive' }));
  expect(
    await screen.findByRole('heading', { name: 'Archived' }),
  ).toBeVisible();
  expect(await row(/^Old card/)).toBeVisible();

  expect(requests.map(({ body }) => body)).toEqual([
    { name: 'Second card', type: 'bank', currency: 'EUR' },
    { name: 'Old card', type: 'bank' },
    { archived: true },
  ]);
});

it('adds a category with a kind and an icon', async () => {
  const { requests } = startFakeApi();
  const { user } = await openApp('/settings/categories');
  await row(/^Groceries$/);
  await user.click(screen.getByRole('button', { name: 'Add category' }));
  const dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Add category' }));
  expect(dialog.getByText('Enter a name.')).toBeVisible();
  await user.type(dialog.getByLabelText('Name'), 'Holidays');
  await user.click(dialog.getByRole('radio', { name: 'Plane' }));
  await user.click(dialog.getByRole('button', { name: 'Add category' }));
  expect(await row(/^Holidays$/)).toBeVisible();
  expect(requests.map(({ body }) => body)).toEqual([
    { name: 'Holidays', kind: 'expense', icon: 'plane' },
  ]);
});

it('keeps a category translated until its name changes', async () => {
  const { requests } = startFakeApi({
    categories: categories.map((category) => ({
      ...category,
      name: `${category.name} in the database`,
    })),
  });
  const { user } = await openApp('/settings/categories');
  await user.click(await row(/^Health$/));
  let dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByLabelText('Name')).toHaveValue('Health');
  await user.click(dialog.getByRole('radio', { name: 'Gift' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(requests).toHaveLength(1));

  await user.click(await row(/^Health$/));
  dialog = within(await screen.findByRole('dialog'));
  await user.type(dialog.getByLabelText('Name'), ' and sport');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await row(/^Health and sport$/)).toBeVisible();
  expect(requests.map(({ body }) => body)).toEqual([
    { icon: 'gift' },
    { icon: 'gift', name: 'Health and sport' },
  ]);
});
