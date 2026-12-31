import type { RouteObject } from 'react-router';
import { routes } from '@/shared/routing';
import { PageSkeleton } from '@/shared/ui/PageSkeleton';
import { ErrorPage } from './ErrorPage';
import { NotFoundPage } from './NotFoundPage';
import { SignedInLayout } from './SignedInLayout';

/** One line per page. `lazy` keeps each page's code out of the first load. */
export const appRoutes: RouteObject[] = [
  {
    ErrorBoundary: ErrorPage,
    HydrateFallback: PageSkeleton,
    children: [
      {
        path: routes.signIn,
        lazy: async () => ({
          Component: (await import('@/modules/auth')).SignInPage,
        }),
      },
      {
        Component: SignedInLayout,
        children: [
          {
            path: routes.home,
            lazy: async () => ({
              Component: (await import('@/modules/home')).HomePage,
            }),
          },
          {
            path: routes.activity,
            lazy: async () => ({
              Component: (await import('@/modules/activity')).ActivityPage,
            }),
          },
          {
            path: routes.month,
            lazy: async () => ({
              Component: (await import('@/modules/month')).MonthPage,
            }),
          },
          {
            path: routes.savings,
            lazy: async () => ({
              Component: (await import('@/modules/savings')).SavingsPage,
            }),
          },
          {
            path: routes.settings,
            lazy: async () => ({
              Component: (await import('@/modules/settings')).SettingsPage,
            }),
          },
          {
            path: routes.settingsAccounts,
            lazy: async () => ({
              Component: (await import('@/modules/settings')).AccountsPage,
            }),
          },
          {
            path: routes.settingsCategories,
            lazy: async () => ({
              Component: (await import('@/modules/settings')).CategoriesPage,
            }),
          },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
