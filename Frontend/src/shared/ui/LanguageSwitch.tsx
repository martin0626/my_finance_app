import { useTranslation } from 'react-i18next';
import { languages, useLanguage } from '../i18n';
import styles from './LanguageSwitch.module.scss';

/** The short form, EN and БГ, for places before sign-in. */
export function LanguageSwitch() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  return (
    <fieldset aria-label={t('language.label')} className={styles.group}>
      {languages.map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={option === language}
          aria-label={t(`language.shortAndName.${option}`)}
          className={styles.button}
          onClick={() => setLanguage(option)}
        >
          {t(`language.short.${option}`)}
        </button>
      ))}
    </fieldset>
  );
}
