import styles from './FormError.module.scss';

/** Why saving failed. What was typed stays in the form. */
export function FormError({ text }: { text: string }) {
  return (
    <p role="alert" className={styles.error}>
      {text}
    </p>
  );
}
