import '@fontsource-variable/onest';
import '@/shared/styles/global.scss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { App } from '@/app/App';
import { i18nReady } from '@/app/i18n';
import { appRoutes } from '@/app/router';
import { startUpdates } from '@/app/updates';
import { routes, takeReturnTo } from '@/shared/routing';
import { startTheme } from '@/shared/theme';

startTheme();

// Back from Google: open the page the user wanted before signing in.
if (window.location.pathname === routes.home) {
  const returnTo = takeReturnTo();
  if (returnTo) window.history.replaceState(null, '', returnTo);
}

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root');

// Wait for the texts, so the first paint never shows their keys.
await i18nReady;

createRoot(root).render(
  <StrictMode>
    <App router={createBrowserRouter(appRoutes)} />
  </StrictMode>,
);

startUpdates();
