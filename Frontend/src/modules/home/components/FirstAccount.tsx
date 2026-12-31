import { useTranslation } from 'react-i18next';
import { AccountForm } from '@/entities/account';
import styles from './FirstAccount.module.scss';

/** What a new user sees first: every expense belongs to an account. */
export function FirstAccount() {
  const { t } = useTranslation('home');
  return (
    <section className={styles.section}>
      <div>
        <h2 className={styles.title}>{t('firstAccount.title')}</h2>
        <p className={styles.text}>{t('firstAccount.text')}</p>
      </div>
      <AccountForm />
    </section>
  );
}
