import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/routing';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import styles from './NotFoundPage.module.scss';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main>
      <Page>
        <PageTitle>{t('notFoundPage.title')}</PageTitle>
        <EmptyState text={t('notFoundPage.text')}>
          <Link to={paths.home()} className={styles.link}>
            {t('notFoundPage.goHome')}
          </Link>
        </EmptyState>
      </Page>
    </main>
  );
}
