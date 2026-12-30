import type { ReactNode } from 'react';
import styles from './Page.module.scss';

/** The margins and width of a page inside the app shell, on every screen size. */
export function Page({ children }: { children: ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
