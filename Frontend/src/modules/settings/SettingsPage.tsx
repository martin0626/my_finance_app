import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';

export function SettingsPage() {
  const { t } = useTranslation('settings');
  return (
    <Page>
      <PageTitle>{t('title')}</PageTitle>
      <EmptyState text={t('comingSoon')} />
    </Page>
  );
}
