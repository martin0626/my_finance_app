import styles from './Avatar.module.scss';

interface AvatarProps {
  name: string;
  size?: 'small' | 'large';
}

/** The first letter of the name. Decoration: the name or control is next to it. */
export function Avatar({ name, size = 'small' }: AvatarProps) {
  const [initial = ''] = name.trim();
  return (
    <span aria-hidden="true" className={`${styles.avatar} ${styles[size]}`}>
      {initial.toLocaleUpperCase()}
    </span>
  );
}
