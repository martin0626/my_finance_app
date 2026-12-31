import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { DateField } from './DateField';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-30T12:00:00'));
});
afterEach(() => vi.useRealTimers());

function Field() {
  const [day, setDay] = useState('2026-12-30');
  return <DateField label="Date" value={day} onChange={setDay} />;
}

it('picks a day from another month, and gives the focus back', async () => {
  render(<Field />);
  const button = screen.getByRole('button', { name: 'Date 30 Dec 2026' });
  await userEvent.click(button);
  await vi.waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Wednesday 30 December' }),
    ).toHaveFocus(),
  );
  expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();

  await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
  await userEvent.click(
    screen.getByRole('button', { name: 'Saturday 14 November' }),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(button).toHaveAccessibleName('Date 14 Nov 2026');
  await vi.waitFor(() => expect(button).toHaveFocus());
});

it('closes with Escape and keeps the day', async () => {
  render(<Field />);
  await userEvent.click(screen.getByRole('button', { name: /^Date/ }));
  await userEvent.keyboard('{ArrowLeft}{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Date 30 Dec 2026' }),
  ).toBeVisible();
});
