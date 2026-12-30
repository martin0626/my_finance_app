import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/routing';
import { Avatar } from './Avatar';
import styles from './ProfileLink.module.scss';
import { useUser } from './useUser';

/** The round button with the user's initial. Opens Settings. */
export function ProfileLink() {
  const { t } = useTranslation();
  const { displayName } = useUser();
  return (
    <Link
      to={paths.settings()}
      aria-label={t('nav.settings')}
      className={styles.link}
    >
      <Avatar name={displayName} />
    </Link>
  );
}
