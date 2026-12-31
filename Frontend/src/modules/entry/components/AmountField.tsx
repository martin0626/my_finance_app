import { useTranslation } from 'react-i18next';
import { useFormat } from '@/shared/lib/format';
import { toTyped } from '@/shared/lib/money';
import styles from './AmountField.module.scss';

interface AmountFieldProps {
  /** As in `shared/lib/money`: with a point in every language. */
  typed: string;
  currency: string;
  minorUnit: number;
  /** Our own keypad is on screen, so the phone's keyboard must stay away. */
  hasKeypad: boolean;
  onChange: (typed: string) => void;
}

export function AmountField({
  typed,
  currency,
  minorUnit,
  hasKeypad,
  onChange,
}: AmountFieldProps) {
  const { t } = useTranslation('entry');
  const { before, after, decimal } = useFormat().moneyParts(currency);
  const text = typed.replace('.', decimal);
  return (
    <label
      className={styles.amount}
      data-empty={text === '' || undefined}
      data-long={text.length > 7 || undefined}
    >
      <span className={styles.label}>{t('amount')}</span>
      <span aria-hidden="true">{before}</span>
      <span className={styles.box}>
        {/* Gives the field the width of its text, so the sign can follow it. */}
        <span aria-hidden="true" className={styles.width}>
          {text || '0'}
        </span>
        <input
          type="text"
          inputMode={hasKeypad ? 'none' : 'decimal'}
          autoComplete="off"
          placeholder="0"
          value={text}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- the first thing to fill in
          autoFocus={!hasKeypad}
          className={styles.input}
          onChange={(event) => {
            const next = toTyped(event.target.value, minorUnit);
            if (next !== undefined) onChange(next);
          }}
        />
      </span>
      <span aria-hidden="true">{after}</span>
    </label>
  );
}
