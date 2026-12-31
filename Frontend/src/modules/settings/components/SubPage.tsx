import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/routing';
import { Icon } from '@/shared/ui/Icon';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import styles from './SubPage.module.scss';

interface SubPageProps {
  title: string;
  children: ReactNode;
}

/** A page that Settings opens, with the way back. */
export function SubPage({ title, children }: SubPageProps) {
  const { t } = useTranslation('settings');
  return (
    <Page>
      <header>
        <Link to={paths.settings()} className={styles.back}>
          <Icon name="chevron-left" size={20} />
          {t('title')}
        </Link>
        <PageTitle>{title}</PageTitle>
      </header>
      <div className={styles.content}>{children}</div>
    </Page>
  );
}
