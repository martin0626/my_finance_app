import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';

/**
 * When a page breaks, or its code can't be loaded: the app is offline or a new
 * version replaced the files. A full reload fixes both.
 */
export function ErrorPage() {
  const { t } = useTranslation();
  return (
    <main>
      <Page>
        <PageTitle>{t('errorPage.title')}</PageTitle>
        <ErrorState
          text={t('errorPage.text')}
          onRetry={() => window.location.reload()}
        />
      </Page>
    </main>
  );
}
