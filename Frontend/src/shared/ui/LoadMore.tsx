import { useEffect, useEffectEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import styles from './LoadMore.module.scss';

interface LoadMoreProps {
  isLoading: boolean;
  onLoad: () => void;
}

/**
 * Under a list that has more: loads it when scrolled near. It is also a button, for
 * the keyboard and for trying again after a failure.
 */
export function LoadMore({ isLoading, onLoad }: LoadMoreProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const load = useEffectEvent(() => {
    if (!isLoading) onLoad();
  });

  useEffect(() => {
    const { current } = ref;
    if (!current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && load(),
      { rootMargin: '400px' },
    );
    observer.observe(current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.more}>
      <Button variant="secondary" disabled={isLoading} onClick={onLoad}>
        {isLoading ? t('loading') : t('loadMore')}
      </Button>
    </div>
  );
}
