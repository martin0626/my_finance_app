import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { type Account, accountQueries } from '@/entities/account';
import {
  type Category,
  categoryQueries,
  useCategoryName,
} from '@/entities/category';
import { useMoney } from '@/entities/currency';
import type { Transaction } from './types';

const noAccounts: Account[] = [];
const noCategories: Category[] = [];

/** How a transaction is shown in every list. */
export function useTransactionText() {
  const { t } = useTranslation();
  const { money } = useMoney();
  const nameOf = useCategoryName();
  const { data: accounts = noAccounts } = useQuery(accountQueries.list());
  const { data: categories = noCategories } = useQuery(categoryQueries.list());

  return (transaction: Transaction) => {
    const { kind, note, amountMinor, currency, original } = transaction;
    const category = categories.find(({ id }) => id === transaction.categoryId);
    const account = accounts.find(({ id }) => id === transaction.accountId);
    const categoryName = category ? nameOf(category) : t(`transaction.${kind}`);
    // Spending is the normal case, so only money that came in has a sign.
    const isIn = amountMinor > 0 && kind !== 'transfer';
    return {
      icon: category?.icon,
      // The user knows it by the note. Without one, the category takes its place.
      name: note ?? categoryName,
      details: note ? categoryName : t(`transaction.${kind}`),
      account: account?.name ?? '',
      amount: isIn
        ? money(amountMinor, currency, 'always')
        : money(Math.abs(amountMinor), currency),
      isIn,
      paid:
        original && money(Math.abs(original.amountMinor), original.currency),
    };
  };
}
