import { useTranslation } from 'react-i18next';
import { addMonths } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import { IconButton } from './IconButton';
import styles from './MonthNav.module.scss';

interface MonthNavProps {
  /** `YYYY-MM`, like `max`: the last month to go to. */
  month: string;
  max: string;
  onChange: (month: string) => void;
}

/** One month back, its name, one month on. */
export function MonthNav({ month, max, onChange }: MonthNavProps) {
  const { t } = useTranslation();
  const format = useFormat();
  return (
    <div className={styles.nav}>
      <IconButton
        icon="chevron-left"
        label={t('previousMonth')}
        // The API knows no days before 1900.
        disabled={month <= '1900-01'}
        onClick={() => onChange(addMonths(month, -1))}
      />
      <span aria-live="polite" className={styles.month}>
        {format.monthTitle(month)}
      </span>
      <IconButton
        icon="chevron-right"
        label={t('nextMonth')}
        disabled={month >= max}
        onClick={() => onChange(addMonths(month, 1))}
      />
    </div>
  );
}
