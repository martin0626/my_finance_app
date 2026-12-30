import { routes } from './paths';

// Google sends the user back to the home address, so the page they wanted has to
// wait in the browser. sessionStorage keeps it in this tab only.
const STORAGE_KEY = 'returnTo';

/** Only a page of this app: the value comes from the URL, which anyone can write. */
export function toSafePath(value: string | null | undefined) {
  if (!value || !URL.canParse(value, window.location.origin)) return undefined;
  const url = new URL(value, window.location.origin);
  const isOurs =
    url.origin === window.location.origin &&
    !url.pathname.startsWith('//') &&
    url.pathname !== routes.signIn;
  return isOurs ? url.pathname + url.search : undefined;
}

export function rememberReturnTo(value: string | undefined): void {
  const path = toSafePath(value);
  try {
    if (path) sessionStorage.setItem(STORAGE_KEY, path);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Without storage the user lands on Home.
  }
}

/** The page to go to after sign-in, once. */
export function takeReturnTo(): string | undefined {
  try {
    const path = toSafePath(sessionStorage.getItem(STORAGE_KEY));
    sessionStorage.removeItem(STORAGE_KEY);
    return path;
  } catch {
    return undefined;
  }
}
