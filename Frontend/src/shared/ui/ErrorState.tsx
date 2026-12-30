import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import styles from './Message.module.scss';

interface ErrorStateProps {
  /** Translated. */
  text: string;
  onRetry: () => void;
}

export function ErrorState({ text, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div role="alert" className={styles.message}>
      <p className={styles.text}>{text}</p>
      <Button variant="secondary" onClick={onRetry}>
        {t('retry')}
      </Button>
    </div>
  );
}
