import { useTranslation } from 'react-i18next';
import { useEntry } from '@/shared/routing';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Overlay } from '@/shared/ui/Overlay';

/** Opens over any page through the URL. See `useEntry`. */
export function EntryOverlay() {
  const { t } = useTranslation('entry');
  const { close } = useEntry();
  return (
    <Overlay title={t('title')} onClose={close}>
      <EmptyState text={t('comingSoon')} />
    </Overlay>
  );
}
