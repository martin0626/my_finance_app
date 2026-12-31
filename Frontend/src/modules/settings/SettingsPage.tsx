import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Avatar, useSignOut, useUser } from '@/entities/user';
import { isUnauthenticated, useErrorText } from '@/shared/api';
import { languages, useLanguage } from '@/shared/i18n';
import { paths } from '@/shared/routing';
import { themeChoices, useTheme } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { Page } from '@/shared/ui/Page';
import { PageTitle } from '@/shared/ui/PageTitle';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { showToast } from '@/shared/ui/toast';
import { DataSection } from './components/DataSection';
import styles from './SettingsPage.module.scss';

// Each language in its own words, so people can always find theirs.
const languageNames = { en: 'English', bg: 'Български' };

/** Theme and language are saved in the profile by the app shell. */
export function SettingsPage() {
  const { t } = useTranslation('settings');
  const { displayName, email } = useUser();
  const { choice, setChoice } = useTheme();
  const { language, setLanguage } = useLanguage();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const errorText = useErrorText();

  const leave = () =>
    signOut.mutate(undefined, {
      onSuccess: async () => {
        await navigate(paths.signIn(), { replace: true });
        // The next person on this device must not see this one's data.
        queryClient.clear();
      },
      onError: (error) => {
        if (!isUnauthenticated(error)) showToast({ message: errorText(error) });
      },
    });

  return (
    <Page>
      <PageTitle>{t('title')}</PageTitle>
      <div className={styles.settings}>
        <div className={styles.profile}>
          <Avatar name={displayName} size="large" />
          <div className={styles.person}>
            <p className={styles.name}>{displayName}</p>
            <p className={styles.email}>{email}</p>
          </div>
        </div>
        <SegmentedControl
          label={t('theme.label')}
          value={choice}
          options={themeChoices.map((value) => ({
            value,
            label: t(`theme.${value}`),
          }))}
          onChange={setChoice}
        />
        <SegmentedControl
          label={t('language')}
          value={language}
          options={languages.map((value) => ({
            value,
            label: languageNames[value],
            lang: value,
          }))}
          onChange={(value) => void setLanguage(value)}
        />
        <DataSection />
        <div>
          <Button variant="text" disabled={signOut.isPending} onClick={leave}>
            {t('signOut')}
          </Button>
        </div>
      </div>
    </Page>
  );
}
