import i18n, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { languages, toLanguage } from '@/shared/i18n';
import { readStored, store } from '@/shared/lib/storage';

const STORAGE_KEY = 'language';

const files = import.meta.glob<{ default: ResourceKey }>([
  '/src/shared/i18n/*.json',
  '/src/modules/*/i18n/*.json',
]);

/** Loads texts per module and language, only when a page needs them. */
const backend: BackendModule = {
  type: 'backend',
  callbackApi: false,
  init() {},
  async read(language: string, namespace: string) {
    const path =
      namespace === 'common'
        ? `/src/shared/i18n/${language}.json`
        : `/src/modules/${namespace}/i18n/${language}.json`;
    const load = files[path];
    if (!load) throw new Error(`Missing translations: ${path}`);
    return (await load()).default;
  },
};

const readLanguage = () => toLanguage(readStored(STORAGE_KEY));

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
  // Only a real change is saved, not the language the app starts in.
  if (language !== readLanguage()) store(STORAGE_KEY, language);
});

export const i18nReady = i18n
  .use(backend)
  .use(initReactI18next)
  .init({
    lng: readLanguage(),
    fallbackLng: 'en',
    supportedLngs: languages,
    ns: ['common'],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
  });

export { i18n };
