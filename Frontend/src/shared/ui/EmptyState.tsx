import type { ReactNode } from 'react';
import styles from './Message.module.scss';

interface EmptyStateProps {
  /** Says what to do next, not only that there is nothing. */
  text: string;
  /** A button or link for that next step. */
  children?: ReactNode;
}

export function EmptyState({ text, children }: EmptyStateProps) {
  return (
    <div className={styles.message}>
      <p className={styles.text}>{text}</p>
      {children}
    </div>
  );
}
