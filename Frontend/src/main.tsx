import '@fontsource-variable/onest';
import '@/shared/styles/global.scss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { i18nReady } from '@/app/i18n';
import { startTheme } from '@/shared/theme';

startTheme();

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root');

// Wait for the texts, so the first paint never shows their keys.
await i18nReady;

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
