import type common from '@/shared/i18n/en.json';

// One line per module, so a wrong key fails `pnpm typecheck`.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
    };
  }
}
