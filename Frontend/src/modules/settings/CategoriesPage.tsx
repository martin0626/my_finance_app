import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type Category,
  CategoryIcon,
  categoryQueries,
  useCategoryName,
} from '@/entities/category';
import { useErrorText } from '@/shared/api';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { CategoryEditor } from './components/CategoryEditor';
import { List, ListRow } from './components/List';
import { SubPage } from './components/SubPage';

export function CategoriesPage() {
  const { t } = useTranslation('settings');
  const errorText = useErrorText();
  const nameOf = useCategoryName();
  const categories = useQuery(categoryQueries.list());
  const [edited, setEdited] = useState<Category | 'new'>();

  const list = (title: string, items: Category[]) =>
    items.length > 0 && (
      <List title={title}>
        {items.map((category) => (
          <ListRow
            key={category.id}
            icon={<CategoryIcon icon={category.icon} />}
            name={nameOf(category)}
            action={() => setEdited(category)}
          />
        ))}
      </List>
    );
  const active = categories.data?.filter(({ archived }) => !archived) ?? [];
  const ofKind = (kind: Category['kind']) =>
    active.filter((category) => category.kind === kind);

  return (
    <SubPage title={t('categories.title')}>
      {categories.data ? (
        <>
          <div>
            <Button variant="secondary" onClick={() => setEdited('new')}>
              {t('categories.add')}
            </Button>
          </div>
          {list(t('categories.expense'), ofKind('expense'))}
          {list(t('categories.income'), ofKind('income'))}
          {list(
            t('archived'),
            categories.data.filter(({ archived }) => archived),
          )}
        </>
      ) : categories.error ? (
        <ErrorState
          text={errorText(categories.error)}
          onRetry={() => void categories.refetch()}
        />
      ) : (
        <Skeleton shape="block" />
      )}
      {edited && (
        <CategoryEditor
          {...(edited !== 'new' && { category: edited })}
          onClose={() => setEdited(undefined)}
        />
      )}
    </SubPage>
  );
}
