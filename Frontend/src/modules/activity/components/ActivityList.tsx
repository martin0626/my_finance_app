import { useInfiniteQuery, useQueries, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { categoryQueries, useCategoryName } from '@/entities/category';
import { useMoney } from '@/entities/currency';
import { type Transaction, transactionQueries } from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { monthOf } from '@/shared/lib/dates';
import { useSearch } from '@/shared/routing';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { LoadMore } from '@/shared/ui/LoadMore';
import { Skeleton } from '@/shared/ui/Skeleton';
import { activitySearch } from '../search';
import styles from './ActivityList.module.scss';
import { DaySection } from './DaySection';

const kinds = { spending: 'expense', income: 'income' } as const;

/** They arrive newest first, so the transactions of a day are next to each other. */
function groupByDay(transactions: Transaction[]): [string, Transaction[]][] {
  const days = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const day = days.get(transaction.occurredOn);
    if (day) day.push(transaction);
    else days.set(transaction.occurredOn, [transaction]);
  }
  return [...days];
}

export function ActivityList() {
  const { t, i18n } = useTranslation('activity');
  const { money } = useMoney();
  const nameOf = useCategoryName();
  const errorText = useErrorText();
  const [{ type, q }] = useSearch(activitySearch);
  const categories = useQuery(categoryQueries.list());
  const isFiltered = Boolean(type ?? q);

  // The API knows only notes: it doesn't know the names in the user's language.
  const lower = (text: string) => text.toLocaleLowerCase(i18n.language);
  const matching = q
    ? categories.data
        ?.filter((category) => lower(nameOf(category)).includes(lower(q)))
        .map(({ id }) => id)
        .slice(0, 200)
    : undefined;
  const list = useInfiniteQuery({
    ...transactionQueries.list({
      ...(type && { kind: kinds[type] }),
      ...(q && { search: q }),
      ...(matching?.length && { searchCategoryId: matching }),
    }),
    // Notes alone are better than nothing when the categories can't load.
    enabled: !q || !categories.isPending,
  });
  const days = groupByDay(list.data?.pages.flatMap(({ items }) => items) ?? []);

  // The whole day's spending. It would not fit a list with only some of its rows.
  const months = isFiltered
    ? []
    : [...new Set(days.map(([day]) => monthOf(day)))];
  const totals = useQueries({
    queries: months.map((month) => transactionQueries.dailyTotals(month)),
  });
  const spentOn = (day: string) => {
    for (const { data } of totals) {
      const total = data?.items.find((item) => item.day === day);
      if (data && total && total.spentMinor > 0)
        return money(total.spentMinor, data.currency);
    }
    return undefined;
  };

  if (!list.data)
    return list.error ? (
      <ErrorState
        text={errorText(list.error)}
        onRetry={() => void list.refetch()}
      />
    ) : (
      <div className={styles.loading}>
        <Skeleton shape="line" />
        <Skeleton shape="line" />
        <Skeleton shape="line" />
        <Skeleton shape="line" />
      </div>
    );
  if (days.length === 0)
    return <EmptyState text={isFiltered ? t('noMatch') : t('empty')} />;

  const loadMore = () => void list.fetchNextPage();
  return (
    <div>
      {days.map(([day, transactions]) => (
        <DaySection
          key={day}
          day={day}
          transactions={transactions}
          spent={spentOn(day)}
        />
      ))}
      {list.isFetchNextPageError ? (
        <ErrorState text={errorText(list.error)} onRetry={loadMore} />
      ) : (
        list.hasNextPage && (
          <LoadMore
            // New for every page, so a short page loads the next one too.
            key={list.data.pages.length}
            isLoading={list.isFetchingNextPage}
            onLoad={loadMore}
          />
        )
      )}
    </div>
  );
}
