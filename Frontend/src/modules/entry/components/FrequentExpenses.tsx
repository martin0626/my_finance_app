import { useTranslation } from 'react-i18next';
import { type Category, useCategoryName } from '@/entities/category';
import { useMoney } from '@/entities/currency';
import type { FrequentExpense } from '@/entities/transaction';
import styles from './FrequentExpenses.module.scss';

interface FrequentExpensesProps {
  items: FrequentExpense[];
  categories: Category[];
  onPick: (expense: FrequentExpense) => void;
}

/** Fill in the form. They never save by themselves. */
export function FrequentExpenses({
  items,
  categories,
  onPick,
}: FrequentExpensesProps) {
  const { t } = useTranslation('entry');
  const { money } = useMoney();
  const nameOf = useCategoryName();
  return (
    <fieldset aria-label={t('frequent')} className={styles.chips}>
      {items.map((expense) => {
        const { note, categoryId, accountId, amountMinor, currency } = expense;
        const category = categories.find(({ id }) => id === categoryId);
        const name = note ?? (category ? nameOf(category) : '');
        return (
          <button
            key={`${accountId} ${categoryId} ${amountMinor} ${note}`}
            type="button"
            className={styles.chip}
            onClick={() => onPick(expense)}
          >
            <span className={styles.name}>{name}</span>{' '}
            <span className={styles.amount}>
              {money(Math.abs(amountMinor), currency)}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
