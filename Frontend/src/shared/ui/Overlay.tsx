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
  /**
   * Takes the place of the visible title. On phones the close button is then on the
   * left and the page fills the screen, so a part of it can scroll.
   */
  header?: ReactNode;
  children: ReactNode;
}

/**
 * Covers the screen on phones and is a centred window on wider screens. Render it
 * only while it is open. Focus stays inside and returns to where it was after.
 */
export function Overlay({ title, onClose, header, children }: OverlayProps) {
  const { t } = useTranslation();
  useReturnFocus();
  return (
    <ModalOverlay
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      className={styles.scrim ?? ''}
    >
      <Modal className={`${styles.window} ${header ? styles.full : ''}`}>
        <Dialog className={styles.dialog ?? ''}>
          <header className={styles.header}>
            <Heading
              slot="title"
              level={2}
              className={(header ? styles.hiddenTitle : styles.title) ?? ''}
            >
              {title}
            </Heading>
            {header}
            <IconButton icon="close" label={t('close')} onClick={onClose} />
          </header>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
