import { useEffect, useState, useSyncExternalStore } from 'react';
import { getToast, hideToast, subscribeToToast } from './toast';
import styles from './Toaster.module.scss';

/** Long enough to read the message and reach the action. */
const VISIBLE_MS = 7000;

/** Shows what `showToast` was given. The app has one. */
export function Toaster() {
  const toast = useSyncExternalStore(subscribeToToast, getToast);
  // Someone who points at the toast or tabs to it still needs it.
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    if (!toast || toast.isSticky || isHeld) return;
    const timer = setTimeout(hideToast, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, isHeld]);

  const action = toast?.action;
  return (
    // Always on the page: screen readers only announce changes inside a region
    // they already know.
    <output className={styles.region}>
      {toast && (
        <div
          className={styles.toast}
          onPointerEnter={() => setIsHeld(true)}
          onPointerLeave={() => setIsHeld(false)}
          onFocus={() => setIsHeld(true)}
          onBlur={() => setIsHeld(false)}
        >
          <span>{toast.message}</span>
          {action && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                setIsHeld(false);
                hideToast();
                action.onPress();
              }}
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </output>
  );
}
