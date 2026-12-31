import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Account, accountQueries } from '@/entities/account';
import { useMoney } from '@/entities/currency';
import { useErrorText } from '@/shared/api';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { AccountEditor } from './components/AccountEditor';
import { List, ListRow } from './components/List';
import { SubPage } from './components/SubPage';

export function AccountsPage() {
  const { t } = useTranslation('settings');
  const { money } = useMoney();
  const errorText = useErrorText();
  const accounts = useQuery(accountQueries.list());
  const [edited, setEdited] = useState<Account | 'new'>();

  const row = (account: Account) => (
    <ListRow
      key={account.id}
      name={account.name}
      value={money(account.balanceMinor, account.currency)}
      action={() => setEdited(account)}
    />
  );
  const active = accounts.data?.filter(({ archived }) => !archived) ?? [];
  const archived = accounts.data?.filter((account) => account.archived) ?? [];

  return (
    <SubPage title={t('accounts.title')}>
      {accounts.data ? (
        <>
          {active.length > 0 ? (
            <List>{active.map(row)}</List>
          ) : (
            <EmptyState text={t('accounts.empty')} />
          )}
          <div>
            <Button variant="secondary" onClick={() => setEdited('new')}>
              {t('accounts.add')}
            </Button>
          </div>
          {archived.length > 0 && (
            <List title={t('archived')}>{archived.map(row)}</List>
          )}
        </>
      ) : accounts.error ? (
        <ErrorState
          text={errorText(accounts.error)}
          onRetry={() => void accounts.refetch()}
        />
      ) : (
        <Skeleton shape="block" />
      )}
      {edited && (
        <AccountEditor
          {...(edited !== 'new' && { account: edited })}
          onClose={() => setEdited(undefined)}
        />
      )}
    </SubPage>
  );
}
