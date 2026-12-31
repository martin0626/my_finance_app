import { useTranslation } from 'react-i18next';
import { activityTypes } from '../search';
import styles from './TypeFilter.module.scss';

type ActivityType = (typeof activityTypes)[number];

interface TypeFilterProps {
  /** `undefined` for everything. */
  value: ActivityType | undefined;
  onChange: (type: ActivityType | undefined) => void;
}

export function TypeFilter({ value, onChange }: TypeFilterProps) {
  const { t } = useTranslation('activity');
  return (
    <fieldset aria-label={t('filter')} className={styles.filters}>
      {([undefined, ...activityTypes] as const).map((type) => (
        <button
          key={type ?? 'all'}
          type="button"
          aria-pressed={type === value}
          className={styles.filter}
          onClick={() => onChange(type)}
        >
          {t(`filters.${type ?? 'all'}`)}
        </button>
      ))}
    </fieldset>
  );
}
