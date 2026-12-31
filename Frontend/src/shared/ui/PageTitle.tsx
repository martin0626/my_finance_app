import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import styles from './PageTitle.module.scss';

interface PageTitleProps {
  children: string;
  /** `large`: larger on computers. `hidden`: only for screen readers, where the design has no title. */
  look?: 'title' | 'large' | 'hero' | 'hidden';
}

// The page whose title was on screen last. Before the first one it is the page the
// app opened with, so leaving early counts as navigation too.
let lastPage = window.location.pathname;

/**
 * The one h1 of a page. It also names the browser tab, and takes the focus after
 * navigation, so screen readers and the keyboard start at the new page.
 */
export function PageTitle({ children, look = 'title' }: PageTitleProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLHeadingElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    // Not on the page the app opens with, nor when only the URL's params change.
    if (lastPage !== pathname) ref.current?.focus();
    lastPage = pathname;
  }, [pathname]);

  useEffect(() => {
    document.title = t('pageTitle', { page: children });
  }, [t, children]);

  return (
    <h1 ref={ref} tabIndex={-1} className={styles[look]}>
      {children}
    </h1>
  );
}
