import { useTranslation } from 'react-i18next';
import {
  type CreateTransaction,
  type Transaction,
  type UpdateTransaction,
  useCreateTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
} from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { showToast } from '@/shared/ui/toast';

/** What it takes to add a deleted one again. */
const toNew = (transaction: Transaction): CreateTransaction | undefined => {
  const { accountId, categoryId, kind, amountMinor, occurredOn } = transaction;
  const { note, original } = transaction;
  if (!categoryId || (kind !== 'expense' && kind !== 'income'))
    return undefined;
  return {
    accountId,
    categoryId,
    kind,
    amountMinor,
    occurredOn,
    ...(note && { note }),
    ...(original && { original }),
  };
};

/** Messages with Undo. They work after the form has closed. */
export function useUndo() {
  const { t } = useTranslation('entry');
  const errorText = useErrorText();
  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();

  const show = (message: string, undo: () => Promise<unknown>) =>
    showToast({
      message,
      action: {
        label: t('undo'),
        onPress: () =>
          void undo().catch((error: unknown) =>
            showToast({ message: errorText(error) }),
          ),
      },
    });

  return {
    added: (message: string, { id }: Transaction) =>
      show(message, () => remove.mutateAsync(id)),
    changed: (
      message: string,
      { id }: Transaction,
      before: UpdateTransaction,
    ) => show(message, () => update.mutateAsync({ id, changes: before })),
    deleted: (message: string, transaction: Transaction) => {
      const body = toNew(transaction);
      if (body) show(message, () => create.mutateAsync(body));
      else showToast({ message });
    },
  };
}
