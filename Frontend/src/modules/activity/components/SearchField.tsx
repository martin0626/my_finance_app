import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './SearchField.module.scss';

const DELAY_MS = 300;

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Reports what was typed once the user pauses. */
export function SearchField({ value, onChange }: SearchFieldProps) {
  const { t } = useTranslation('activity');
  const [text, setText] = useState(value);
  // The value it was last in step with: a link can change it too.
  const [known, setKnown] = useState(value);
  if (value !== known) {
    setKnown(value);
    if (value !== text.trim()) setText(value);
  }

  const report = useEffectEvent(() => {
    if (text.trim() !== value) onChange(text.trim());
  });
  useEffect(() => {
    const timer = setTimeout(() => report(), DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <input
      type="search"
      aria-label={t('search')}
      placeholder={t('search')}
      value={text}
      maxLength={100}
      autoComplete="off"
      enterKeyHint="search"
      className={styles.input}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
