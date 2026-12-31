import { useTranslation } from 'react-i18next';
import type { Category } from './types';

/** Default categories are translated. The user's own show exactly as typed. */
export function useCategoryName() {
  const { t } = useTranslation();
  return ({ defaultKey, name }: Pick<Category, 'defaultKey' | 'name'>) =>
    defaultKey ? t(`categories.${defaultKey}`) : name;
}
