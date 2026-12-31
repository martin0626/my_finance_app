import { useTranslation } from 'react-i18next';
import { type Transaction, TransactionRow } from '@/entities/transaction';
import { addDays, today } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import styles from './DaySection.module.scss';

interface DaySectionProps {
  day: string;
  transactions: Transaction[];
  /** Formatted. What the day cost, if anything. */
  spent: string | undefined;
}

export function DaySection({ day, transactions, spent }: DaySectionProps) {
  const { t } = useTranslation('activity');
  const format = useFormat();
  const now = today();
  const title = () => {
    if (day === now) return t('today');
    if (day === addDays(now, -1)) return t('yesterday');
    return format.dayTitle(day);
  };
  return (
    <section>
      <header className={styles.header}>
        <h2 className={styles.title}>{title()}</h2>
        {spent && (
          <span className={styles.spent}>{t('spent', { amount: spent })}</span>
        )}
      </header>
      {transactions.map((transaction) => (
        <TransactionRow
          key={transaction.id}
          transaction={transaction}
          hasColumns
        />
      ))}
    </section>
  );
}
