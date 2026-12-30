import { useTranslation } from 'react-i18next';
import { googleSignInUrl } from '@/entities/user';
import { PageTitle } from '@/shared/ui/PageTitle';

export function SignInPage() {
  const { t } = useTranslation('auth');
  return (
    <main>
      <PageTitle look="hero">{t('title')}</PageTitle>
      <a href={googleSignInUrl}>{t('signIn')}</a>
    </main>
  );
}
