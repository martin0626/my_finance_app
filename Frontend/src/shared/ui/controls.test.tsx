import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { LanguageSwitch } from './LanguageSwitch';
import { SegmentedControl } from './SegmentedControl';
import { Select } from './Select';
import { TextField } from './TextField';
import { ThemeButton } from './ThemeButton';

it('ThemeButton switches between light and dark, and says which is next', async () => {
  const user = userEvent.setup();
  render(<ThemeButton />);
  await user.click(
    screen.getByRole('button', { name: 'Switch to dark theme' }),
  );
  expect(document.documentElement.dataset.theme).toBe('dark');
  await user.click(
    screen.getByRole('button', { name: 'Switch to light theme' }),
  );
  expect(document.documentElement.dataset.theme).toBe('light');
});

it('LanguageSwitch changes every text and marks the language in use', async () => {
  const user = userEvent.setup();
  render(<LanguageSwitch />);
  expect(screen.getByRole('button', { name: /English/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await user.click(screen.getByRole('button', { name: /Български/ }));
  expect(await screen.findByRole('group', { name: 'Език' })).toBeVisible();
  expect(screen.getByRole('button', { name: /Български/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('SegmentedControl works with the mouse and the arrow keys', async () => {
  const user = userEvent.setup();
  function Example() {
    const [value, setValue] = useState<'a' | 'b'>('a');
    return (
      <SegmentedControl
        label="Letter"
        value={value}
        options={[
          { value: 'a', label: 'First' },
          { value: 'b', label: 'Second' },
        ]}
        onChange={setValue}
      />
    );
  }
  render(<Example />);
  expect(screen.getByRole('radiogroup', { name: 'Letter' })).toBeVisible();

  await user.click(screen.getByRole('radio', { name: 'Second' }));
  expect(screen.getByRole('radio', { name: 'Second' })).toBeChecked();
  await user.keyboard('{ArrowLeft}');
  expect(screen.getByRole('radio', { name: 'First' })).toBeChecked();
});

it('TextField ties its label and error to the input', () => {
  const { rerender } = render(<TextField label="Name" />);
  expect(screen.getByRole('textbox', { name: 'Name' })).toBeValid();

  rerender(<TextField label="Name" error="Enter a name" />);
  const input = screen.getByRole('textbox', { name: 'Name' });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription('Enter a name');
});

it('Select has a label and its options', async () => {
  const user = userEvent.setup();
  render(
    <Select
      label="Account"
      options={[
        { value: '1', label: 'Bank' },
        { value: '2', label: 'Cash' },
      ]}
    />,
  );
  const select = screen.getByRole('combobox', { name: 'Account' });
  await user.selectOptions(select, 'Cash');
  expect(select).toHaveValue('2');
});
