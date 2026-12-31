import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { accountQueries } from '@/entities/account';
import { categoryQueries } from '@/entities/category';
import { useUser } from '@/entities/user';
import { useFormat } from '@/shared/lib/format';
import { paths } from '@/shared/routing';
import { List, ListRow } from './List';

/** A count that can't load just stays empty: the page behind it says why. */
export function DataSection() {
  const { t } = useTranslation('settings');
  const { baseCurrency } = useUser();
  const format = useFormat();
  const accounts = useQuery(accountQueries.list()).data;
  const categories = useQuery(categoryQueries.list()).data;

  const count = (items: { archived: boolean }[] | undefined) =>
    items && format.number(items.filter(({ archived }) => !archived).length);

  return (
    <List title={t('data')}>
      <ListRow
        name={t('accounts.title')}
        value={count(accounts)}
        action={paths.settingsAccounts()}
      />
      <ListRow
        name={t('categories.title')}
        value={count(categories)}
        action={paths.settingsCategories()}
      />
      <ListRow name={t('mainCurrency')} value={baseCurrency} />
    </List>
  );
}
