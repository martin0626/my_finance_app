import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { Button } from './Button';
import styles from './ConfirmDialog.module.scss';
import { useReturnFocus } from './useReturnFocus';

interface ConfirmDialogProps {
  title: string;
  text: string;
  /** Says what happens, not "Yes". */
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** Also Escape. */
  onCancel: () => void;
}

/** Asks before something that can't be undone. Render it only while it is open. */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useReturnFocus();
  return (
    <ModalOverlay
      isOpen
      onOpenChange={(isOpen) => !isOpen && onCancel()}
      className={styles.scrim ?? ''}
    >
      <Modal className={styles.window ?? ''}>
        <Dialog role="alertdialog" className={styles.dialog ?? ''}>
          <Heading slot="title" level={2} className={styles.title ?? ''}>
            {title}
          </Heading>
          <p>{text}</p>
          <div className={styles.buttons}>
            <Button onClick={onCancel}>{cancelLabel}</Button>
            <Button variant="text" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
