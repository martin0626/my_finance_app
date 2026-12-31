import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/entities/currency';
import { transactionQueries } from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { today } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import { useHomeDate } from '@/shared/routing';
import { ErrorState } from '@/shared/ui/ErrorState';
import { MonthGrid } from '@/shared/ui/MonthGrid';
import { Skeleton } from '@/shared/ui/Skeleton';
import styles from './CalendarPanel.module.scss';
import { Coin } from './Coin';

/** What was spent on the day and in the month, and a coin for every day. */
export function CalendarPanel() {
  const { t } = useTranslation('home');
  const format = useFormat();
  const { money } = useMoney();
  const errorText = useErrorText();
  const { month, selected, toggleDay } = useHomeDate();
  const totals = useQuery(transactionQueries.dailyTotals(month));
  const now = today();

  const spent = new Map(
    totals.data?.items.map(({ day, spentMinor }) => [day, spentMinor]),
  );
  const largest = Math.max(0, ...spent.values());
  const amount = (amountMinor: number) =>
    totals.data && money(amountMinor, totals.data.currency);

  /** The area grows with the amount, so the width follows its square root. */
  const coinSize = (day: string) => {
    const spentMinor = spent.get(day) ?? 0;
    return spentMinor > 0 ? Math.sqrt(spentMinor / largest) : undefined;
  };
  const label = (day: string) => {
    const name = format.day(day);
    if (day > now) return t('dayFuture', { day: name });
    const spentMinor = spent.get(day);
    return spentMinor
      ? t('dayLabel', { day: name, amount: amount(spentMinor) })
      : t('dayEmpty', { day: name });
  };
  const inMonth = t('spentIn', { month: format.monthName(month) });

  return (
    <section aria-label={t('calendar')} className={styles.panel}>
      <div className={styles.totals}>
        <div aria-live="polite">
          {totals.data ? (
            <p className={styles.total}>
              {amount(
                selected ? (spent.get(selected) ?? 0) : totals.data.totalMinor,
              )}
            </p>
          ) : (
            <div className={styles.loading}>
              {totals.error ? (
                <ErrorState
                  text={errorText(totals.error)}
                  onRetry={() => void totals.refetch()}
                />
              ) : (
                <Skeleton shape="title" />
              )}
            </div>
          )}
          <p className={styles.caption}>
            {!selected
              ? inMonth
              : selected === now
                ? t('spentToday')
                : t('spentOn', { day: format.day(selected) })}
          </p>
        </div>
        {selected && totals.data && (
          <div className={styles.month}>
            <p className={styles.monthTotal}>
              {amount(totals.data.totalMinor)}
            </p>
            <p className={styles.caption}>{inMonth}</p>
          </div>
        )}
      </div>
      <MonthGrid
        label={format.monthTitle(month)}
        month={month}
        selected={selected}
        max={now}
        getLabel={label}
        onSelect={toggleDay}
      >
        {(day) => (
          <Coin day={day} size={coinSize(day)} isSelected={day === selected} />
        )}
      </MonthGrid>
    </section>
  );
}
