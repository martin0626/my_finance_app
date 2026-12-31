import { Icon } from '@/shared/ui/Icon';
import type { Category } from './types';

/** Decoration only: the category's name is always next to it. */
export function CategoryIcon({ icon }: Pick<Category, 'icon'>) {
  return <Icon name={icon} size={24} />;
}
