import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { accountQueries } from '@/entities/account';
import { ProfileLink } from '@/entities/user';
import { monthOf, today } from '@/shared/lib/dates';
import { useHomeDate } from '@/shared/routing';
import { MonthNav } from '@/shared/ui/MonthNav';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import { ThemeButton } from '@/shared/ui/ThemeButton';
import { CalendarPanel } from './components/CalendarPanel';
import { DayList } from './components/DayList';
import { FirstAccount } from './components/FirstAccount';
import styles from './HomePage.module.scss';

export function HomePage() {
  const { t } = useTranslation('home');
  const { data: accounts } = useQuery(accountQueries.list());
  const { month, showMonth } = useHomeDate();

  const actions = (
    <div className={styles.actions}>
      <ThemeButton />
      <ProfileLink />
    </div>
  );

  if (accounts?.length === 0)
    return (
      <Page>
        <header className={styles.header}>
          <PageTitle>{t('title')}</PageTitle>
          {actions}
        </header>
        <FirstAccount />
      </Page>
    );

  return (
    <div className={styles.page}>
      <PageTitle look="hidden">{t('title')}</PageTitle>
      <div className={styles.top}>
        <header className={styles.header}>
          <MonthNav month={month} max={monthOf(today())} onChange={showMonth} />
          {actions}
        </header>
        <div className={styles.calendar}>
          <CalendarPanel />
        </div>
      </div>
      <div className={styles.list}>
        <DayList />
      </div>
    </div>
  );
}
