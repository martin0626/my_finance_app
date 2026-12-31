import { useSyncExternalStore } from 'react';

// The same width as $tablet in the styles.
const query = '(width < 600px)';

const subscribe = (onChange: () => void) => {
  const phone = window.matchMedia(query);
  phone.addEventListener('change', onChange);
  return () => phone.removeEventListener('change', onChange);
};

/** Only for behaviour, such as our own keypad. Layout belongs in the styles. */
export const useIsPhone = (): boolean =>
  useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
