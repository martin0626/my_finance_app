import { useQuery } from '@tanstack/react-query';
import { currencyQueries } from '@/entities/currency';
import { userQueries } from '@/entities/user';
import { isUnauthenticated, useErrorText } from '@/shared/api';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Page } from '@/shared/ui/Page';
import { PageSkeleton } from '@/shared/ui/PageSkeleton';
import { AppShell } from './shell/AppShell';

/** Around every page that needs a session. */
export function SignedInLayout() {
  const user = useQuery(userQueries.me());
  // Every amount needs its currency's decimals, so no page shows before them.
  const currencies = useQuery(currencyQueries.list());
  const errorText = useErrorText();

  if (user.data && currencies.data) return <AppShell />;
  const error = user.error ?? currencies.error;
  // Without a session, App is already on its way to the sign-in page.
  if (!error || isUnauthenticated(error)) return <PageSkeleton />;
  return (
    <main>
      <Page>
        <ErrorState
          text={errorText(error)}
          onRetry={() => {
            if (user.error) void user.refetch();
            if (currencies.error) void currencies.refetch();
          }}
        />
      </Page>
    </main>
  );
}
