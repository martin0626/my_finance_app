import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthGrid } from './MonthGrid';

function show(month: string, selected?: string) {
  const onSelect = vi.fn<(day: string) => void>();
  render(
    <MonthGrid
      label="December"
      month={month}
      selected={selected}
      max="2026-12-30"
      getLabel={(day) => day}
      onSelect={onSelect}
    >
      {(day) => Number(day.slice(8))}
    </MonthGrid>,
  );
  return onSelect;
}

const day = (name: string) => screen.getByRole('button', { name });

it('shows the days up to the last allowed one', async () => {
  const onSelect = show('2026-12', '2026-12-30');
  expect(screen.getAllByRole('button')).toHaveLength(31);
  expect(day('2026-12-30')).toHaveAttribute('aria-pressed', 'true');
  expect(day('2026-12-31')).toBeDisabled();
  await userEvent.click(day('2026-12-05'));
  expect(onSelect).toHaveBeenCalledWith('2026-12-05');
});

it('moves with the arrow keys and stays in the month', async () => {
  const onSelect = show('2026-12', '2026-12-30');
  await userEvent.tab();
  expect(day('2026-12-30')).toHaveFocus();
  // Tomorrow can't be picked.
  await userEvent.keyboard('{ArrowRight}');
  expect(day('2026-12-30')).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
  expect(day('2026-12-22')).toHaveFocus();
  await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');
  expect(day('2026-12-01')).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('2026-12-01');
  // Tab leaves the calendar instead of going through every day.
  await userEvent.tab();
  expect(document.body).toHaveFocus();
});

it('starts at the first day of a month without a selected one', async () => {
  show('2026-11');
  await userEvent.tab();
  expect(day('2026-11-01')).toHaveFocus();
});
