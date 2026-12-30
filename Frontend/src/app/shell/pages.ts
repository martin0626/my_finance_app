import { paths } from '@/shared/routing';

/** The four main pages, in the order of the tab bar and the sidebar. */
export const mainPages = [
  { name: 'home', to: paths.home() },
  { name: 'activity', to: paths.activity() },
  { name: 'month', to: paths.month() },
  { name: 'savings', to: paths.savings() },
] as const;
