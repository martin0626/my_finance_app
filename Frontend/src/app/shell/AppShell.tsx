import { lazy, Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useEntry } from '@/shared/routing';
import { PageSkeleton } from '@/shared/ui/PageSkeleton';
import { Toaster } from '@/shared/ui/Toaster';
import styles from './AppShell.module.scss';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { usePreferencesSync } from './usePreferencesSync';

const EntryOverlay = lazy(async () => ({
  default: (await import('@/modules/entry')).EntryOverlay,
}));

/** What stays around every page: the navigation, messages and Add expense. */
export function AppShell() {
  const { entry } = useEntry();
  usePreferencesSync();
  return (
    <div className={styles.shell}>
      <header className={styles.sidebar}>
        <Sidebar />
      </header>
      <main className={styles.content}>
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
      <div className={styles.tabs}>
        <TabBar />
      </div>
      <div className={styles.toaster}>
        <Toaster />
      </div>
      {entry && (
        <Suspense>
          <EntryOverlay />
        </Suspense>
      )}
      <ScrollRestoration />
    </div>
  );
}
