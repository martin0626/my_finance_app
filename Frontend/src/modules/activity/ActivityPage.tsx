import { useTranslation } from 'react-i18next';
import { useSearch } from '@/shared/routing';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import styles from './ActivityPage.module.scss';
import { ActivityList } from './components/ActivityList';
import { SearchField } from './components/SearchField';
import { TypeFilter } from './components/TypeFilter';
import { activitySearch } from './search';

/** Everything that moved money, newest first. */
export function ActivityPage() {
  const { t } = useTranslation('activity');
  const [{ type, q = '' }, setSearch] = useSearch(activitySearch);
  return (
    <Page>
      <div className={styles.page}>
        <PageTitle look="large">{t('title')}</PageTitle>
        <div className={styles.controls}>
          <SearchField
            value={q}
            onChange={(text) => setSearch({ q: text }, { replace: true })}
          />
          <TypeFilter
            value={type}
            onChange={(next) => setSearch({ type: next }, { replace: true })}
          />
        </div>
        <ActivityList />
      </div>
    </Page>
  );
}
