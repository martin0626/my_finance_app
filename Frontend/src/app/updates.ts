import { registerSW } from 'virtual:pwa-register';
import { showToast } from '@/shared/ui/toast';
import { i18n } from './i18n';

/**
 * Keeps a copy of the app's files on the device, so it opens without a connection.
 * A new version waits until the user wants it: a reload on its own could lose what
 * they are typing.
 */
export function startUpdates(): void {
  const update = registerSW({
    onNeedRefresh: () =>
      showToast({
        message: i18n.t('update.available'),
        action: {
          label: i18n.t('update.install'),
          onPress: () => {
            // The plugin doesn't reload a page that was opened before the app was
            // on the device, such as the first visit.
            navigator.serviceWorker.addEventListener(
              'controllerchange',
              () => window.location.reload(),
              { once: true },
            );
            void update();
          },
        },
        isSticky: true,
      }),
    onRegisteredSW: (_, registration) => {
      // An installed app can stay open for days without loading a page.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible')
          // Without a connection there is nothing to update.
          registration?.update().catch(() => {});
      });
    },
  });
}
