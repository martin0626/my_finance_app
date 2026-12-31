import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { type Category, CategoryIcon } from '@/entities/category';
import styles from './IconPicker.module.scss';

const icons = [
  'basket',
  'cup',
  'bus',
  'house',
  'bag',
  'heart',
  'briefcase',
  'gift',
  'coins',
  'bolt',
  'ticket',
  'plane',
  'tag',
] as const satisfies readonly Category['icon'][];

interface IconPickerProps {
  value: Category['icon'];
  onChange: (icon: Category['icon']) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const { t } = useTranslation('settings');
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id}>
      <div id={id} className={styles.label}>
        {t('categories.icon')}
      </div>
      <div className={styles.icons}>
        {icons.map((icon) => (
          <label key={icon} className={styles.icon}>
            <input
              type="radio"
              name={id}
              value={icon}
              aria-label={t(`icons.${icon}`)}
              checked={icon === value}
              onChange={() => onChange(icon)}
              className={styles.input}
            />
            <span className={styles.shape}>
              <CategoryIcon icon={icon} />
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
