import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { accountQueries } from '@/entities/account';
import { ProfileLink } from '@/entities/user';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import { ThemeButton } from '@/shared/ui/ThemeButton';
import { FirstAccount } from './components/FirstAccount';
import styles from './HomePage.module.scss';

export function HomePage() {
  const { t } = useTranslation('home');
  const { data: accounts } = useQuery(accountQueries.list());
  return (
    <Page>
      <header className={styles.header}>
        <PageTitle>{t('title')}</PageTitle>
        <div className={styles.actions}>
          <ThemeButton />
          <ProfileLink />
        </div>
      </header>
      {accounts?.length === 0 ? (
        <FirstAccount />
      ) : (
        <EmptyState text={t('comingSoon')} />
      )}
    </Page>
  );
}
