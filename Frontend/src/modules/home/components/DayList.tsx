import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { transactionQueries, TransactionRow } from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { firstDayOf, lastDayOf } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import { useEntry, useHomeDate } from '@/shared/routing';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { Skeleton } from '@/shared/ui/Skeleton';
import styles from './DayList.module.scss';

/** The selected day, or the whole month, newest first. */
export function DayList() {
  const { t } = useTranslation('home');
  const format = useFormat();
  const errorText = useErrorText();
  const { month, selected } = useHomeDate();
  const { open } = useEntry();
  const list = useInfiniteQuery(
    transactionQueries.list({
      from: selected ?? firstDayOf(month),
      to: selected ?? lastDayOf(month),
    }),
  );
  const monthName = format.monthName(month);

  // Money moved between the user's own accounts is not spending.
  const items = list.data?.pages
    .flatMap((page) => page.items)
    .filter(({ kind }) => kind === 'expense' || kind === 'income');

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>
        {selected
          ? format.dayTitle(selected)
          : t('allOf', { month: monthName })}
      </h2>
      {/* Its own scroll area on computers, which the keyboard must reach. */}
      <div className={styles.list}>
        {items ? (
          <>
            {items.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                showDay={!selected}
              />
            ))}
            {list.hasNextPage ? (
              <LoadMore
                // New for every page, so a short page loads the next one too.
                key={list.data?.pages.length}
                isLoading={list.isFetchingNextPage}
                onLoad={() => void list.fetchNextPage()}
              />
            ) : (
              items.length === 0 && (
                <p className={styles.empty}>
                  {selected
                    ? t('emptyDay')
                    : t('emptyMonth', { month: monthName })}
                </p>
              )
            )}
          </>
        ) : list.error ? (
          <ErrorState
            text={errorText(list.error)}
            onRetry={() => void list.refetch()}
          />
        ) : (
          <div className={styles.loading}>
            <Skeleton shape="line" />
            <Skeleton shape="line" />
            <Skeleton shape="line" />
          </div>
        )}
      </div>
      <div className={styles.add}>
        <Button variant="secondary" onClick={() => open()}>
          {selected ? t('addToDay') : t('addToMonth', { month: monthName })}
        </Button>
      </div>
    </section>
  );
}
