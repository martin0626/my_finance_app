import { useTranslation } from 'react-i18next';
import { CategoryIcon } from '@/entities/category';
import { useFormat } from '@/shared/lib/format';
import { useEntry } from '@/shared/routing';
import { Icon } from '@/shared/ui/Icon';
import styles from './TransactionRow.module.scss';
import type { Transaction } from './types';
import { useTransactionText } from './useTransactionText';

interface TransactionRowProps {
  transaction: Transaction;
  /** For a list of many days without titles. */
  showDay?: boolean;
  /** On computers: one line with category and account in columns. */
  hasColumns?: boolean;
}

/** One transaction in a list. Pressing it opens it for editing. */
export function TransactionRow({
  transaction,
  showDay = false,
  hasColumns = false,
}: TransactionRowProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const { open } = useEntry();
  const text = useTransactionText()(transaction);
  const { id, kind, occurredOn } = transaction;

  const paid = text.paid
    ? t('transaction.detailsPaid', { details: text.details, amount: text.paid })
    : text.details;
  const details = showDay
    ? t('transaction.onDay', { day: format.day(occurredOn), details: paid })
    : paid;

  const content = (
    <>
      <span className={styles.icon}>
        {text.icon ? (
          <CategoryIcon icon={text.icon} />
        ) : (
          <Icon name={kind === 'transfer' ? 'transfer' : 'coins'} size={24} />
        )}
      </span>
      <span className={styles.main}>
        <span className={styles.name}>{text.name}</span>
        <span className={styles.details}>{details}</span>
        {hasColumns && text.paid && (
          <span className={styles.paid}>
            {t('transaction.paid', { amount: text.paid })}
          </span>
        )}
      </span>
      {hasColumns && (
        <>
          <span className={styles.column}>{text.details}</span>
          <span className={styles.column}>{text.account}</span>
        </>
      )}
      <span
        className={styles.amount}
        data-look={
          text.isIn ? 'in' : kind === 'transfer' ? 'transfer' : undefined
        }
      >
        {text.amount}
      </span>
    </>
  );

  const className = `${styles.row} ${hasColumns ? styles.columns : ''}`;
  // Transfers and balance corrections aren't expenses or income, so the form for
  // those can't edit them.
  return kind === 'expense' || kind === 'income' ? (
    <button
      type="button"
      className={`${className} ${styles.button}`}
      onClick={() => open({ id })}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}
