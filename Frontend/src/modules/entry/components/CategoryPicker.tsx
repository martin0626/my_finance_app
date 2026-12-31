import { useTranslation } from 'react-i18next';
import {
  type Category,
  CategoryIcon,
  useCategoryName,
} from '@/entities/category';
import styles from './CategoryPicker.module.scss';

interface CategoryPickerProps {
  categories: Category[];
  value: string | undefined;
  onChange: (id: string) => void;
}

export function CategoryPicker({
  categories,
  value,
  onChange,
}: CategoryPickerProps) {
  const { t } = useTranslation('entry');
  const nameOf = useCategoryName();
  return (
    <fieldset aria-label={t('category')} className={styles.categories}>
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          aria-pressed={category.id === value}
          className={styles.category}
          onClick={() => onChange(category.id)}
        >
          <CategoryIcon icon={category.icon} />
          <span className={styles.name}>{nameOf(category)}</span>
        </button>
      ))}
    </fieldset>
  );
}
