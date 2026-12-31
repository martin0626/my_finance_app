import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { type Account, accountQueries } from '@/entities/account';
import { categoryQueries } from '@/entities/category';
import { transactionQueries } from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { paths, useEntry } from '@/shared/routing';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Overlay } from '@/shared/ui/Overlay';
import { Skeleton } from '@/shared/ui/Skeleton';
import { EntryForm } from './components/EntryForm';
import { type Kind, KindSwitch } from './components/KindSwitch';
import styles from './EntryOverlay.module.scss';

/** Opens over any page through the URL. See `useEntry`. */
export function EntryOverlay() {
  const { t } = useTranslation('entry');
  const errorText = useErrorText();
  const { entry = 'new', close } = useEntry();
  const isNew = entry === 'new';
  const [newKind, setNewKind] = useState<Kind>('expense');

  const accounts = useQuery(accountQueries.list());
  const categories = useQuery(categoryQueries.list());
  const frequent = useQuery({
    ...transactionQueries.frequent(),
    enabled: isNew,
  });
  const detail = useQuery({
    ...transactionQueries.detail(entry),
    enabled: !isNew,
  });
  const transaction = isNew ? undefined : detail.data;

  const needed = [accounts, categories, ...(isNew ? [] : [detail])];
  const failed = needed.filter(({ error }) => error);

  // The amount is in the currency of its account, so that can't change later.
  const usable = accounts.data?.filter(({ id, archived, currency }) =>
    transaction
      ? id === transaction.accountId ||
        (!archived && currency === transaction.currency)
      : !archived,
  );
  const kind = transaction ? transaction.kind : newKind;
  const canEdit = kind === 'expense' || kind === 'income';
  const title = t(
    `title.${isNew ? 'add' : 'edit'}.${canEdit ? kind : 'expense'}`,
  );

  const content = () => {
    if (usable && categories.data && (isNew || transaction)) {
      if (!canEdit) return <p>{t('notEditable')}</p>;
      if (!hasAny(usable))
        return (
          <>
            <p>{t('noAccounts')}</p>
            <Link to={paths.settingsAccounts()} replace className={styles.link}>
              {t('openAccounts')}
            </Link>
          </>
        );
      return (
        <EntryForm
          key={entry}
          accounts={usable}
          categories={categories.data}
          frequent={frequent.data ?? []}
          kind={kind}
          {...(transaction && { transaction })}
        />
      );
    }
    const [first] = failed;
    if (first)
      return (
        <ErrorState
          text={errorText(first.error)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      );
    return (
      <>
        <Skeleton shape="title" />
        <Skeleton shape="block" />
        <Skeleton shape="line" />
        <Skeleton shape="line" />
      </>
    );
  };

  return (
    <Overlay
      title={title}
      onClose={close}
      header={
        isNew ? (
          <KindSwitch value={newKind} onChange={setNewKind} />
        ) : (
          <span aria-hidden="true" className={styles.title}>
            {title}
          </span>
        )
      }
    >
      {content()}
    </Overlay>
  );
}

const hasAny = (accounts: Account[]): accounts is [Account, ...Account[]] =>
  accounts.length > 0;
