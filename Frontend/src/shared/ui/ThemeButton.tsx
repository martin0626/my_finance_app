import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';

/** Switches between light and dark. `system` is a choice in Settings. */
export function ThemeButton() {
  const { t } = useTranslation();
  const { theme, setChoice } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <IconButton
      icon={next === 'light' ? 'sun' : 'moon'}
      label={t(`theme.switchTo.${next}`)}
      onClick={() => setChoice(next)}
    />
  );
}
