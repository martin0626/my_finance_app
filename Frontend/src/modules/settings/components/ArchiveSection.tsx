import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';
import styles from './ArchiveSection.module.scss';

interface ArchiveSectionProps {
  isArchived: boolean;
  isPending: boolean;
  onChange: (archived: boolean) => void;
}

/** Accounts and categories are archived, not deleted, because entries use them. */
export function ArchiveSection({
  isArchived,
  isPending,
  onChange,
}: ArchiveSectionProps) {
  const { t } = useTranslation('settings');
  return (
    <div className={styles.section}>
      <Button
        variant="text"
        disabled={isPending}
        onClick={() => onChange(!isArchived)}
      >
        {isArchived ? t('restore') : t('archive')}
      </Button>
      {!isArchived && <p className={styles.hint}>{t('archiveHint')}</p>}
    </div>
  );
}
