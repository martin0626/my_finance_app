import { useRef } from 'react';
import { useBlocker } from 'react-router';
import { routes } from '@/shared/routing';

/**
 * Stops the form from closing while it has something typed. The form is in the URL,
 * so the close button, Escape and the back button are all the same navigation.
 */
export function useDiscardGuard(isDirty: boolean) {
  const canLeave = useRef(false);
  const blocker = useBlocker(
    ({ nextLocation }) =>
      isDirty &&
      !canLeave.current &&
      !new URLSearchParams(nextLocation.search).has('entry') &&
      // The session has ended, so there is nothing to stay for.
      nextLocation.pathname !== routes.signIn,
  );
  return {
    isAsking: blocker.state === 'blocked',
    discard: () => blocker.proceed?.(),
    stay: () => blocker.reset?.(),
    /** Call it before closing a form that is saved. */
    allowLeaving: () => {
      canLeave.current = true;
    },
  };
}
