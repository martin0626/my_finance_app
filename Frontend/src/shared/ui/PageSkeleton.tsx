import { useTranslation } from 'react-i18next';
import { Page } from './Page';
import styles from './PageSkeleton.module.scss';
import { Skeleton } from './Skeleton';

/** Stands in for a page whose code or data is still loading. */
export function PageSkeleton() {
  const { t } = useTranslation();
  return (
    <Page>
      <output className={styles.text}>{t('loading')}</output>
      <Skeleton shape="title" />
      <Skeleton shape="block" />
      <Skeleton shape="line" />
      <Skeleton shape="line" />
    </Page>
  );
}
