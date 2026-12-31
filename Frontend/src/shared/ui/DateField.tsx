import { useId, useRef, useState } from 'react';
import { Dialog, Popover } from 'react-aria-components';
import { monthOf, today } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import styles from './DateField.module.scss';
import { Icon } from './Icon';
import { MonthGrid } from './MonthGrid';
import { MonthNav } from './MonthNav';

interface DateFieldProps {
  /** For screen readers: the design shows only the date. */
  label: string;
  /** `YYYY-MM-DD` */
  value: string;
  onChange: (day: string) => void;
}

/** A day up to today, picked from the same calendar as on Home. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const format = useFormat();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(monthOf(value));
  const now = today();

  const open = () => {
    setMonth(monthOf(value));
    setIsOpen(true);
  };

  return (
    <div>
      <span id={`${id}-label`} className={styles.label}>
        {label}
      </span>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-labelledby={`${id}-label ${id}-value`}
        className={styles.button}
        onClick={open}
      >
        <span id={`${id}-value`} className={styles.value}>
          {format.shortDate(value)}
        </span>
        <Icon name="calendar" size={18} />
      </button>
      <Popover
        triggerRef={button}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        placement="bottom start"
        className={styles.popover ?? ''}
      >
        <Dialog aria-label={label} className={styles.dialog ?? ''}>
          <MonthNav month={month} max={monthOf(now)} onChange={setMonth} />
          <MonthGrid
            label={label}
            month={month}
            selected={value}
            max={now}
            hasFocus
            getLabel={format.dayTitle}
            onSelect={(day) => {
              onChange(day);
              setIsOpen(false);
            }}
          >
            {(day) => (
              <span
                className={styles.day}
                data-selected={day === value || undefined}
              >
                {Number(day.slice(8))}
              </span>
            )}
          </MonthGrid>
        </Dialog>
      </Popover>
    </div>
  );
}
