import type { ComponentProps } from 'react';
import { Icon, type IconName } from './Icon';
import styles from './IconButton.module.scss';

interface IconButtonProps extends Omit<
  ComponentProps<'button'>,
  'aria-label' | 'children' | 'className' | 'type'
> {
  icon: IconName;
  /** Translated. Says what the button does, for people who can't see the icon. */
  label: string;
}

export function IconButton({ icon, label, ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      className={styles.button}
    >
      <Icon name={icon} />
    </button>
  );
}
