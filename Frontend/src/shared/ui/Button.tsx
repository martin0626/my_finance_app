import type { ComponentProps } from 'react';
import styles from './Button.module.scss';

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className'> {
  /** `primary` is the one main action, `secondary` an outline, `text` a link-like action. */
  variant?: 'primary' | 'secondary' | 'text';
  /** `large` for saving at the end of a form that fills the screen. */
  size?: 'normal' | 'large';
}

export function Button({
  variant = 'primary',
  size = 'normal',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      // oxlint-disable-next-line react/button-has-type -- "button" by default
      type={type}
      className={`${styles.button} ${styles[variant]} ${size === 'large' ? styles.large : ''}`}
    />
  );
}
