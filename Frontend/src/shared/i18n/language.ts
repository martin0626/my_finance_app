import { useTranslation } from 'react-i18next';

export const languages = ['en', 'bg'] as const;

export type Language = (typeof languages)[number];

/** English for anything we don't know, such as a damaged saved value. */
export const toLanguage = (value: string | null | undefined): Language =>
  languages.find((language) => language === value) ?? 'en';

/** The language on screen, and how to change it. The app saves the choice. */
export function useLanguage() {
  const { i18n } = useTranslation();
  return {
    language: toLanguage(i18n.resolvedLanguage),
    setLanguage: (language: Language) => i18n.changeLanguage(language),
  };
}
