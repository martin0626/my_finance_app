import { useEffect, useState } from 'react';

/**
 * Gives the focus back to the control that opened an overlay. React Aria does this
 * too, but sometimes while the page behind is still `inert`, and then the browser
 * ignores it and keyboard users start at the top again.
 */
export function useReturnFocus(): void {
  const [opener] = useState(() => document.activeElement);

  useEffect(
    () => () => {
      // After React Aria's own clean-up, which removes `inert`.
      setTimeout(() => {
        const isFocusLost = document.activeElement === document.body;
        if (isFocusLost && opener instanceof HTMLElement) opener.focus();
      });
    },
    [opener],
  );
}
