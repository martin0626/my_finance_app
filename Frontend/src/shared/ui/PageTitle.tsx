import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import styles from './PageTitle.module.scss';

interface PageTitleProps {
  children: string;
  look?: 'title' | 'hero';
}

// The page whose title was on screen last, if any.
let lastPage: string | undefined;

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
    if (lastPage !== undefined && lastPage !== pathname) ref.current?.focus();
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
