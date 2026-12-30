import { useSyncExternalStore } from 'react';
import {
  getTheme,
  getThemeChoice,
  setThemeChoice,
  subscribeToTheme,
} from './theme';

/** `choice` is what the user picked, `theme` is what is on screen. */
export function useTheme() {
  const choice = useSyncExternalStore(subscribeToTheme, getThemeChoice);
  const theme = useSyncExternalStore(subscribeToTheme, getTheme);
  return { choice, theme, setChoice: setThemeChoice };
}
