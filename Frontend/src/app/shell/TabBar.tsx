import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router';
import { useEntry } from '@/shared/routing';
import { Icon } from '@/shared/ui/Icon';
import { mainPages } from './pages';
import styles from './TabBar.module.scss';

const [home, activity, month, savings] = mainPages;

/** The main navigation on phones and tablets. */
export function TabBar() {
  const { t } = useTranslation();
  const { open } = useEntry();

  const tab = ({ name, to }: (typeof mainPages)[number]) => (
    <NavLink to={to} end className={styles.tab}>
      <Icon name={name} />
      {t(`nav.${name}`)}
    </NavLink>
  );

  return (
    <nav aria-label={t('nav.label')} className={styles.bar}>
      <div className={styles.tabs}>
        {tab(home)}
        {tab(activity)}
        <button
          type="button"
          aria-label={t('nav.addExpense')}
          className={styles.add}
          onClick={() => open()}
        >
          <Icon name="plus" size={26} />
        </button>
        {tab(month)}
        {tab(savings)}
      </div>
    </nav>
  );
}
