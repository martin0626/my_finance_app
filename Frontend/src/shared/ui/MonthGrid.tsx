import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';
import { addDays, monthOf, weeksOf } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import styles from './MonthGrid.module.scss';

interface MonthGridProps {
  /** Translated. What the days are for. */
  label: string;
  /** `YYYY-MM` */
  month: string;
  /** `YYYY-MM-DD`, like `max`: later days can't be picked. */
  selected?: string | undefined;
  max: string;
  /** Moves the focus to the selected day at the start, for a calendar that opens. */
  hasFocus?: boolean;
  /** What a day looks like. */
  children: (day: string) => ReactNode;
  /** What a screen reader says for a day. */
  getLabel: (day: string) => string;
  onSelect: (day: string) => void;
}

const steps: Partial<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/**
 * The days of a month, in weeks from Monday. Tab reaches one day, and the arrow
 * keys move between the days, so nobody has to press Tab 31 times.
 */
export function MonthGrid({
  label,
  month,
  selected,
  max,
  hasFocus = false,
  children,
  getLabel,
  onSelect,
}: MonthGridProps) {
  const format = useFormat();
  const grid = useRef<HTMLFieldSetElement>(null);
  const [focused, setFocused] = useState<string>();

  const canPick = (day: string | undefined) =>
    day !== undefined && monthOf(day) === month && day <= max;
  const tabStop = [focused, selected, max].find(canPick) ?? `${month}-01`;

  const move = (event: KeyboardEvent) => {
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    const next = addDays(tabStop, step);
    if (!canPick(next)) return;
    setFocused(next);
    grid.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus();
  };

  return (
    <div>
      <div aria-hidden="true" className={styles.weekdays}>
        {format.weekdays().map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      <fieldset ref={grid} aria-label={label} className={styles.days}>
        {weeksOf(month)
          .flat()
          .map((day, index) =>
            day === null ? (
              <span key={index} />
            ) : (
              <button
                key={day}
                type="button"
                data-day={day}
                disabled={day > max}
                aria-label={getLabel(day)}
                aria-pressed={day === selected}
                tabIndex={day === tabStop ? 0 : -1}
                // oxlint-disable-next-line jsx-a11y/no-autofocus -- it opened by a press
                autoFocus={hasFocus && day === tabStop}
                className={styles.day}
                onFocus={() => setFocused(day)}
                onKeyDown={move}
                onClick={() => onSelect(day)}
              >
                {children(day)}
              </button>
            ),
          )}
      </fieldset>
    </div>
  );
}
