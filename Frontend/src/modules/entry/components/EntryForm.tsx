import { type FormEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Account } from '@/entities/account';
import { type Category, useCategoryName } from '@/entities/category';
import { useMoney } from '@/entities/currency';
import {
  type FrequentExpense,
  type Transaction,
  type UpdateTransaction,
  useCreateTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
} from '@/entities/transaction';
import { useErrorText } from '@/shared/api';
import { today } from '@/shared/lib/dates';
import { useFormat } from '@/shared/lib/format';
import { fromAmountMinor, toAmountMinor, toTyped } from '@/shared/lib/money';
import { useIsPhone } from '@/shared/lib/useIsPhone';
import { useEntry } from '@/shared/routing';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { DateField } from '@/shared/ui/DateField';
import { FormError } from '@/shared/ui/FormError';
import { Select } from '@/shared/ui/Select';
import { TextField } from '@/shared/ui/TextField';
import { useDiscardGuard } from '../hooks/useDiscardGuard';
import { useUndo } from '../hooks/useUndo';
import { getLastAccount, setLastAccount } from '../lastAccount';
import { AmountField } from './AmountField';
import { CategoryPicker } from './CategoryPicker';
import styles from './EntryForm.module.scss';
import { FrequentExpenses } from './FrequentExpenses';
import { Keypad } from './Keypad';
import type { Kind } from './KindSwitch';

/** What is inside the window. `EntryOverlay` loads the data and draws the window. */
interface EntryFormProps {
  /** At least one that can be used. */
  accounts: [Account, ...Account[]];
  categories: Category[];
  frequent: FrequentExpense[];
  kind: Kind;
  /** To change this one. Without it, the form adds one. */
  transaction?: Transaction;
}

export function EntryForm({
  accounts,
  categories,
  frequent,
  kind,
  transaction,
}: EntryFormProps) {
  const { t } = useTranslation('entry');
  const format = useFormat();
  const { money, minorUnitOf } = useMoney();
  const nameOf = useCategoryName();
  const errorText = useErrorText();
  const isPhone = useIsPhone();
  const { date, close, closeAndShow } = useEntry();
  const undo = useUndo();
  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();

  const [initial] = useState(() => {
    const lastAccount = getLastAccount();
    const account = accounts.find(({ id }) => id === lastAccount);
    return {
      typed: transaction
        ? fromAmountMinor(
            transaction.amountMinor,
            minorUnitOf(transaction.currency),
          )
        : '',
      categoryId: transaction?.categoryId ?? '',
      accountId: transaction?.accountId ?? (account ?? accounts[0]).id,
      day: transaction?.occurredOn ?? date ?? today(),
      note: transaction?.note ?? '',
    };
  });
  const [fields, setFields] = useState(initial);
  const change = (changes: Partial<typeof initial>) =>
    setFields((current) => ({ ...current, ...changes }));
  const { typed, categoryId, accountId, day, note } = fields;

  const isDirty = (Object.keys(initial) as (keyof typeof initial)[]).some(
    (key) => fields[key] !== initial[key],
  );
  const guard = useDiscardGuard(isDirty);

  const account = accounts.find(({ id }) => id === accountId) ?? accounts[0];
  const { currency } = account;
  const minorUnit = minorUnitOf(currency);
  const amountMinor = toAmountMinor(typed, minorUnit) ?? 0;
  // After switching between expense and income, the old pick doesn't count.
  const category = categories.find(
    (item) => item.id === categoryId && item.kind === kind,
  );
  const amount = money(amountMinor, currency);

  // Set at once, so a double tap can't save twice before the next render.
  const isBusy = useRef(false);
  const run = async (action: () => Promise<void>) => {
    if (isBusy.current) return;
    isBusy.current = true;
    try {
      await action();
    } catch {
      // The mutation keeps the error, and the form shows it.
      isBusy.current = false;
    }
  };
  const isPending = create.isPending || update.isPending || remove.isPending;
  const error = create.error ?? update.error ?? remove.error;

  const add = async () => {
    const saved = await create.mutateAsync({
      kind,
      accountId: account.id,
      categoryId,
      amountMinor: kind === 'expense' ? -amountMinor : amountMinor,
      occurredOn: day,
      ...(note.trim() && { note }),
    });
    setLastAccount(account.id);
    guard.allowLeaving();
    closeAndShow(day);
    undo.added(
      t('saved', { amount, category: category ? nameOf(category) : '' }),
      saved,
    );
  };

  const edit = async (old: Transaction) => {
    // Money that came back is an expense above zero, and stays one.
    const next = {
      accountId: account.id,
      categoryId,
      amountMinor: old.amountMinor < 0 ? -amountMinor : amountMinor,
      occurredOn: day,
      note: note.trim() || null,
    };
    // Only what changed: the rest may no longer be allowed, such as a category that
    // was archived since.
    const changes: UpdateTransaction = {};
    const before: UpdateTransaction = {};
    const compare = <Key extends keyof typeof next>(key: Key) => {
      if (next[key] === old[key]) return;
      Object.assign(changes, { [key]: next[key] });
      Object.assign(before, { [key]: old[key] });
    };
    (Object.keys(next) as (keyof typeof next)[]).forEach(compare);
    if (Object.keys(changes).length > 0) {
      const saved = await update.mutateAsync({ id: old.id, changes });
      undo.changed(t('changed'), saved, before);
    }
    guard.allowLeaving();
    closeAndShow(day);
  };

  const erase = async (old: Transaction) => {
    await remove.mutateAsync(old.id);
    guard.allowLeaving();
    close();
    const oldCategory = categories.find(({ id }) => id === old.categoryId);
    const texts = {
      amount: money(Math.abs(old.amountMinor), old.currency),
      category: oldCategory ? nameOf(oldCategory) : '',
    };
    undo.deleted(t('deleted', texts), old);
  };

  const canSave = amountMinor > 0 && category !== undefined && !isPending;
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (canSave) void run(transaction ? () => edit(transaction) : add);
  };
  const saveText = () => {
    if (amountMinor === 0) return t('enterAmount');
    if (!category) return t('pickCategory');
    return day === today()
      ? t('save', { amount })
      : t('saveOn', { amount, day: format.day(day) });
  };

  const changeAccount = (id: string) => {
    const next = accounts.find((item) => item.id === id) ?? account;
    // A currency with fewer decimals keeps only the whole part.
    const newTyped =
      toTyped(typed, minorUnitOf(next.currency)) ?? typed.split('.')[0] ?? '';
    change({ accountId: next.id, typed: newTyped });
  };

  const fillIn = (expense: FrequentExpense) => {
    const next = accounts.find(({ id }) => id === expense.accountId);
    change({
      typed: fromAmountMinor(
        expense.amountMinor,
        minorUnitOf(expense.currency),
      ),
      categoryId: expense.categoryId,
      note: expense.note ?? '',
      ...(next && { accountId: next.id }),
    });
  };

  const shownCategories = categories.filter(
    (item) =>
      item.kind === kind && (!item.archived || item.id === initial.categoryId),
  );

  return (
    <>
      <form noValidate className={styles.form} onSubmit={save}>
        <AmountField
          typed={typed}
          currency={currency}
          minorUnit={minorUnit}
          hasKeypad={isPhone}
          onChange={(next) => change({ typed: next })}
        />
        <div className={styles.fields}>
          {!transaction && kind === 'expense' && frequent.length > 0 && (
            <FrequentExpenses
              items={frequent}
              categories={categories}
              onPick={fillIn}
            />
          )}
          <CategoryPicker
            categories={shownCategories}
            value={categoryId}
            onChange={(id) => change({ categoryId: id })}
          />
          <div className={styles.details}>
            <DateField
              label={t('date')}
              value={day}
              onChange={(next) => change({ day: next })}
            />
            <Select
              label={t('account')}
              isLabelHidden
              value={account.id}
              options={accounts.map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              onChange={(event) => changeAccount(event.target.value)}
            />
            <div className={styles.note}>
              <TextField
                label={t('note')}
                isLabelHidden
                placeholder={t('notePlaceholder')}
                value={note}
                maxLength={500}
                autoComplete="off"
                onChange={(event) => change({ note: event.target.value })}
              />
            </div>
          </div>
        </div>
        {isPhone && (
          <Keypad
            typed={typed}
            currency={currency}
            minorUnit={minorUnit}
            onChange={(next) => change({ typed: next })}
          />
        )}
        {error && <FormError text={errorText(error)} />}
        <div className={styles.actions}>
          <Button type="submit" size="large" disabled={!canSave}>
            {saveText()}
          </Button>
          {transaction && (
            <Button
              variant="text"
              disabled={isPending}
              onClick={() => void run(() => erase(transaction))}
            >
              {t('delete')}
            </Button>
          )}
        </div>
      </form>
      {guard.isAsking && (
        <ConfirmDialog
          title={t('discard.title')}
          text={t('discard.text')}
          confirmLabel={t('discard.close')}
          cancelLabel={t('discard.stay')}
          onConfirm={guard.discard}
          onCancel={guard.stay}
        />
      )}
    </>
  );
}
