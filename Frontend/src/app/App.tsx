import { QueryClientProvider } from '@tanstack/react-query';
import { Suspense, useState } from 'react';
import { I18nProvider } from 'react-aria-components';
import type { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { useLanguage } from '@/shared/i18n';
import { paths, routes } from '@/shared/routing';
import { createQueryClient } from './queryClient';

type AppRouter = ReturnType<typeof createBrowserRouter>;

/** The session has ended: sign in again, then come back to the same page. */
async function goToSignIn(router: AppRouter): Promise<void> {
  const { pathname, search } = router.state.location;
  if (pathname === routes.signIn) return;
  const page = pathname + search;
  await router.navigate(
    paths.signIn({ returnTo: page === routes.home ? undefined : page }),
    { replace: true },
  );
}

export function App({ router }: { router: AppRouter }) {
  const { language } = useLanguage();
  const [queryClient] = useState(() => {
    let isLeaving = false;
    const client = createQueryClient(() => {
      // Several requests can find the session gone. A second redirect would cut off
      // the first and clear the data while the old page is still on screen.
      if (isLeaving) return;
      isLeaving = true;
      // Clear after leaving, or the page on screen would ask for its data again.
      void goToSignIn(router)
        .then(() => client.clear())
        .finally(() => (isLeaving = false));
    });
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider locale={language}>
        <Suspense>
          <RouterProvider router={router} />
        </Suspense>
      </I18nProvider>
    </QueryClientProvider>
  );
}
