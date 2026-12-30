import { useQuery } from '@tanstack/react-query';
import { userQueries } from '@/entities/user';
import { isUnauthenticated, useErrorText } from '@/shared/api';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Page } from '@/shared/ui/Page';
import { PageSkeleton } from '@/shared/ui/PageSkeleton';
import { AppShell } from './shell/AppShell';

/** Around every page that needs a session. */
export function SignedInLayout() {
  const { data: user, error, refetch } = useQuery(userQueries.me());
  const errorText = useErrorText();

  if (user) return <AppShell />;
  // Without a session, App is already on its way to the sign-in page.
  if (!error || isUnauthenticated(error)) return <PageSkeleton />;
  return (
    <main>
      <Page>
        <ErrorState text={errorText(error)} onRetry={() => void refetch()} />
      </Page>
    </main>
  );
}
