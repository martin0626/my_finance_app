import { useTranslation } from 'react-i18next';
import {
  type Account,
  AccountForm,
  useUpdateAccount,
} from '@/entities/account';
import { useErrorText } from '@/shared/api';
import { FormError } from '@/shared/ui/FormError';
import { Overlay } from '@/shared/ui/Overlay';
import { ArchiveSection } from './ArchiveSection';

interface AccountEditorProps {
  /** Without it, a new one. */
  account?: Account;
  onClose: () => void;
}

export function AccountEditor({ account, onClose }: AccountEditorProps) {
  const { t } = useTranslation('settings');
  const errorText = useErrorText();
  const archive = useUpdateAccount();
  return (
    <Overlay
      title={account ? t('accounts.edit') : t('accounts.add')}
      onClose={onClose}
    >
      <AccountForm {...(account && { account })} onDone={onClose} />
      {account && (
        <>
          {archive.error && <FormError text={errorText(archive.error)} />}
          <ArchiveSection
            isArchived={account.archived}
            isPending={archive.isPending}
            onChange={(archived) =>
              archive.mutate(
                { id: account.id, changes: { archived } },
                { onSuccess: onClose },
              )
            }
          />
        </>
      )}
    </Overlay>
  );
}
