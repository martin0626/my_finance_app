import { useEffect, useEffectEvent, useState } from 'react';
import { type UpdateUser, useUpdateUser, useUser } from '@/entities/user';
import { isUnauthenticated, useErrorText } from '@/shared/api';
import { toLanguage } from '@/shared/i18n';
import {
  getThemeChoice,
  setThemeChoice,
  subscribeToTheme,
} from '@/shared/theme';
import { showToast } from '@/shared/ui/toast';
import { i18n } from '../i18n';

/**
 * Keeps theme and language the same on all devices. At the start the profile wins
 * over the device. After that, every change on this device goes to the profile,
 * wherever in the app it was made.
 */
export function usePreferencesSync(): void {
  const user = useUser();
  const [profile] = useState(user);
  const { mutate } = useUpdateUser();
  const errorText = useErrorText();

  const showError = useEffectEvent((error: unknown) => {
    // Without a session, App is already on its way to the sign-in page.
    if (!isUnauthenticated(error)) showToast({ message: errorText(error) });
  });

  useEffect(() => {
    const saved: UpdateUser = {
      theme: profile.theme,
      language: profile.language,
    };
    setThemeChoice(profile.theme);
    void i18n.changeLanguage(profile.language);

    const save = (changes: UpdateUser) =>
      mutate(changes, {
        onError: (error) => {
          // Forget what we thought was saved, so the next change is sent again.
          if (changes.theme) delete saved.theme;
          if (changes.language) delete saved.language;
          showError(error);
        },
      });

    const saveTheme = () => {
      const theme = getThemeChoice();
      if (theme === saved.theme) return;
      saved.theme = theme;
      save({ theme });
    };
    const saveLanguage = (value: string) => {
      const language = toLanguage(value);
      if (language === saved.language) return;
      saved.language = language;
      save({ language });
    };

    const stopTheme = subscribeToTheme(saveTheme);
    i18n.on('languageChanged', saveLanguage);
    return () => {
      stopTheme();
      i18n.off('languageChanged', saveLanguage);
    };
  }, [profile, mutate]);
}
