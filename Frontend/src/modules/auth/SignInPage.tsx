import { useTranslation } from 'react-i18next';
import { googleSignInUrl } from '@/entities/user';
import { rememberReturnTo, useSearch } from '@/shared/routing';
import { LanguageSwitch } from '@/shared/ui/LanguageSwitch';
import { PageTitle } from '@/shared/ui/PageTitle';
import { ThemeButton } from '@/shared/ui/ThemeButton';
import { Coins } from './components/Coins';
import googleLogo from './components/google.svg';
import { signInSearch } from './search';
import styles from './SignInPage.module.scss';

export function SignInPage() {
  const { t } = useTranslation('auth');
  const [{ error, returnTo }] = useSearch(signInSearch);
  return (
    <main className={styles.page}>
      <div className={styles.controls}>
        <LanguageSwitch />
        <ThemeButton />
      </div>
      <div className={styles.picture}>
        <Coins />
      </div>
      <div className={styles.content}>
        <PageTitle look="hero">{t('title')}</PageTitle>
        <p className={styles.intro}>{t('intro')}</p>
        {error && (
          <p role="alert" className={styles.error}>
            {t(`errors.${error}`)}
          </p>
        )}
        <a
          href={googleSignInUrl}
          className={styles.google}
          onClick={() => rememberReturnTo(returnTo)}
        >
          <img src={googleLogo} alt="" width={20} height={20} />
          {t('signIn')}
        </a>
        <p className={styles.privacy}>{t('privacy')}</p>
      </div>
    </main>
  );
}
