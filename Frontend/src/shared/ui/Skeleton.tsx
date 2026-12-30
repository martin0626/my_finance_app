import styles from './Skeleton.module.scss';

interface SkeletonProps {
  /** The text or part it stands for, so nothing jumps when the content arrives. */
  shape: 'title' | 'line' | 'block';
}

/** A grey stand-in while content loads. The page around it says so in words. */
export function Skeleton({ shape }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={`${styles.skeleton} ${styles[shape]}`} />
  );
}
