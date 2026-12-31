import { useTranslation } from 'react-i18next';
import { useFormat } from '@/shared/lib/format';
import { type AmountKey, pressKey } from '@/shared/lib/money';
import { Icon } from '@/shared/ui/Icon';
import styles from './Keypad.module.scss';

const keys: AmountKey[] = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '.',
  '0',
  'delete',
];

interface KeypadProps {
  typed: string;
  currency: string;
  minorUnit: number;
  onChange: (typed: string) => void;
}

/** Only on phones: bigger keys than their keyboard, and nothing jumps. */
export function Keypad({ typed, currency, minorUnit, onChange }: KeypadProps) {
  const { t } = useTranslation('entry');
  const { decimal } = useFormat().moneyParts(currency);

  const content = (key: AmountKey) => {
    if (key === 'delete') return <Icon name="backspace" size={26} />;
    return key === '.' ? decimal : key;
  };
  const label = (key: AmountKey) => {
    if (key === 'delete') return t('deleteDigit');
    return key === '.' ? t('decimalPoint') : undefined;
  };

  return (
    <fieldset aria-label={t('keypad')} className={styles.keypad}>
      {keys.map((key) =>
        // A currency without decimals leaves the place empty.
        key === '.' && minorUnit === 0 ? (
          <span key={key} />
        ) : (
          <button
            key={key}
            type="button"
            aria-label={label(key)}
            className={styles.key}
            onClick={() => onChange(pressKey(typed, key, minorUnit))}
          >
            {content(key)}
          </button>
        ),
      )}
    </fieldset>
  );
}
