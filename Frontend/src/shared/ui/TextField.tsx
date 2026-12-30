import { type ComponentProps, useId } from 'react';
import styles from './TextField.module.scss';

interface TextFieldProps extends Omit<
  ComponentProps<'input'>,
  'className' | 'id' | 'aria-invalid' | 'aria-describedby'
> {
  label: string;
  /** Translated. Says what is wrong and how to fix it. */
  error?: string | undefined;
}

export function TextField({ label, error, ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        type="text"
        {...props}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : errorId}
        className={styles.input}
      />
      {error !== undefined && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
