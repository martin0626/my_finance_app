import type { ReactNode } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';
import styles from './Overlay.module.scss';
import { useReturnFocus } from './useReturnFocus';

interface OverlayProps {
  title: string;
  /** Called by the close button and Escape. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Covers the screen on phones and is a centred window on wider screens. Render it
 * only while it is open. Focus stays inside and returns to where it was after.
 */
export function Overlay({ title, onClose, children }: OverlayProps) {
  const { t } = useTranslation();
  useReturnFocus();
  return (
    <ModalOverlay
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      className={styles.scrim ?? ''}
    >
      <Modal className={styles.window ?? ''}>
        <Dialog className={styles.dialog ?? ''}>
          <header className={styles.header}>
            <Heading slot="title" level={2} className={styles.title ?? ''}>
              {title}
            </Heading>
            <IconButton icon="close" label={t('close')} onClick={onClose} />
          </header>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
