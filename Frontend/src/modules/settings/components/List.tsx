import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from '@/shared/ui/Icon';
import styles from './List.module.scss';

interface ListProps {
  title?: string;
  children: ReactNode;
}

/** Rows with a line under each, as in the design's "Your data". */
export function List({ title, children }: ListProps) {
  return (
    <section>
      {title && <h2 className={styles.title}>{title}</h2>}
      <ul>{children}</ul>
    </section>
  );
}

interface ListRowProps {
  icon?: ReactNode;
  name: string;
  /** Shown at the end: a count or an amount. */
  value?: string | undefined;
  /** Opens this page or runs this. Without both, the row only shows something. */
  action?: string | (() => void);
}

export function ListRow({ icon, name, value, action }: ListRowProps) {
  const content = (
    <>
      {icon && <span className={styles.icon}>{icon}</span>}
      <span className={styles.name}>{name}</span>
      <span className={styles.value}>{value}</span>
      {action && (
        <span className={styles.arrow}>
          <Icon name="chevron-right" size={18} />
        </span>
      )}
    </>
  );
  return (
    <li className={styles.item}>
      {typeof action === 'string' ? (
        <Link to={action} className={styles.row}>
          {content}
        </Link>
      ) : action ? (
        <button type="button" className={styles.row} onClick={action}>
          {content}
        </button>
      ) : (
        <div className={styles.row}>{content}</div>
      )}
    </li>
  );
}
