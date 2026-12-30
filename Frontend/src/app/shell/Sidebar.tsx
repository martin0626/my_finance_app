import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { Avatar, useUser } from '@/entities/user';
import { paths, useEntry } from '@/shared/routing';
import { useTheme } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { mainPages } from './pages';
import styles from './Sidebar.module.scss';

/** The main navigation on computers. */
export function Sidebar() {
  const { t } = useTranslation();
  const { open } = useEntry();
  const { displayName } = useUser();
  const { theme, setChoice } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <div className={styles.sidebar}>
      <Button onClick={() => open()}>
        <Icon name="plus" size={20} />
        {t('nav.addExpense')}
      </Button>
      <nav aria-label={t('nav.label')} className={styles.pages}>
        {mainPages.map(({ name, to }) => (
          <NavLink key={name} to={to} end className={styles.row}>
            <Icon name={name} />
            {t(`nav.${name}`)}
          </NavLink>
        ))}
      </nav>
      <div className={styles.group}>
        <button
          type="button"
          className={styles.row}
          onClick={() => setChoice(nextTheme)}
        >
          <Icon name={nextTheme === 'light' ? 'sun' : 'moon'} />
          {t(`theme.named.${nextTheme}`)}
        </button>
        <NavLink
          to={paths.settings()}
          className={`${styles.row} ${styles.settings}`}
        >
          <Avatar name={displayName} />
          {t('nav.settings')}
        </NavLink>
      </div>
    </div>
  );
}
