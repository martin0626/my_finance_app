import type activity from '@/modules/activity/i18n/en.json';
import type auth from '@/modules/auth/i18n/en.json';
import type entry from '@/modules/entry/i18n/en.json';
import type home from '@/modules/home/i18n/en.json';
import type month from '@/modules/month/i18n/en.json';
import type savings from '@/modules/savings/i18n/en.json';
import type settings from '@/modules/settings/i18n/en.json';
import type common from '@/shared/i18n/en.json';

// One line per module, so a wrong key fails `pnpm typecheck`.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      activity: typeof activity;
      auth: typeof auth;
      entry: typeof entry;
      home: typeof home;
      month: typeof month;
      savings: typeof savings;
      settings: typeof settings;
    };
  }
}
