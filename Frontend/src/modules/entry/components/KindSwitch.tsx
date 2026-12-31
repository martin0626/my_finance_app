import { useTranslation } from 'react-i18next';
import styles from './KindSwitch.module.scss';

const kinds = ['expense', 'income'] as const;
export type Kind = (typeof kinds)[number];

interface KindSwitchProps {
  value: Kind;
  onChange: (kind: Kind) => void;
}

export function KindSwitch({ value, onChange }: KindSwitchProps) {
  const { t } = useTranslation('entry');
  const { t: common } = useTranslation();
  return (
    <fieldset aria-label={t('kind')} className={styles.switch}>
      {kinds.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={kind === value}
          className={styles.kind}
          onClick={() => onChange(kind)}
        >
          {common(`transaction.${kind}`)}
        </button>
      ))}
    </fieldset>
  );
}
