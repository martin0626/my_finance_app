import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMoney } from '@/entities/currency';
import { useUser } from '@/entities/user';
import { useErrorText } from '@/shared/api';
import { today } from '@/shared/lib/dates';
import { toAmountMinor } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { FormError } from '@/shared/ui/FormError';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { TextField } from '@/shared/ui/TextField';
import styles from './AccountForm.module.scss';
import { useCreateAccount, useUpdateAccount } from './queries';
import type { Account } from './types';

const types = ['bank', 'cash'] as const;

interface AccountFormProps {
  /** To change this one. Without it, the form adds an account. */
  account?: Account;
  onDone?: () => void;
}

/** New accounts are in the user's own currency. */
export function AccountForm({ account, onDone }: AccountFormProps) {
  const { t } = useTranslation();
  const { baseCurrency } = useUser();
  const { money, minorUnitOf } = useMoney();
  const errorText = useErrorText();
  const create = useCreateAccount();
  const update = useUpdateAccount();
  const { error, isPending } = account ? update : create;

  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState(account?.type ?? 'bank');
  const [balance, setBalance] = useState('');
  // Mistakes show after the first try to save, not while typing.
  const [showErrors, setShowErrors] = useState(false);

  const balanceMinor = toAmountMinor(balance, minorUnitOf(baseCurrency));
  const isNameMissing = name.trim() === '';
  const isBalanceWrong = balance.trim() !== '' && balanceMinor === undefined;
  // Savings accounts come later, and keep their type here.
  const shownType = types.find((known) => known === type);

  const save = (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (isNameMissing || isBalanceWrong || isPending) return;
    const onSuccess = () => onDone?.();
    if (account)
      update.mutate({ id: account.id, changes: { name, type } }, { onSuccess });
    else
      create.mutate(
        {
          name,
          type,
          currency: baseCurrency,
          ...(balanceMinor && {
            openingBalance: { amountMinor: balanceMinor, occurredOn: today() },
          }),
        },
        { onSuccess },
      );
  };

  return (
    <form noValidate className={styles.form} onSubmit={save}>
      <TextField
        label={t('account.name')}
        value={name}
        maxLength={100}
        autoComplete="off"
        error={
          showErrors && isNameMissing ? t('account.nameMissing') : undefined
        }
        onChange={(event) => setName(event.target.value)}
      />
      {shownType && (
        <SegmentedControl
          label={t('account.type')}
          value={shownType}
          options={types.map((value) => ({
            value,
            label: t(`account.types.${value}`),
          }))}
          onChange={setType}
        />
      )}
      {!account && (
        <TextField
          label={t('account.openingBalance', { currency: baseCurrency })}
          value={balance}
          inputMode="decimal"
          autoComplete="off"
          error={
            showErrors && isBalanceWrong
              ? t('account.balanceInvalid', {
                  example: money(125_000, baseCurrency),
                })
              : undefined
          }
          onChange={(event) => setBalance(event.target.value)}
        />
      )}
      {error && <FormError text={errorText(error)} />}
      <Button type="submit" disabled={isPending}>
        {account ? t('save') : t('account.add')}
      </Button>
    </form>
  );
}
