import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type Category,
  useCategoryName,
  useCreateCategory,
  useUpdateCategory,
} from '@/entities/category';
import { useErrorText } from '@/shared/api';
import { Button } from '@/shared/ui/Button';
import { FormError } from '@/shared/ui/FormError';
import { Overlay } from '@/shared/ui/Overlay';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { TextField } from '@/shared/ui/TextField';
import { ArchiveSection } from './ArchiveSection';
import styles from './CategoryEditor.module.scss';
import { IconPicker } from './IconPicker';

const kinds = ['expense', 'income'] as const;

interface CategoryEditorProps {
  /** Without it, a new one. */
  category?: Category;
  onClose: () => void;
}

export function CategoryEditor({ category, onClose }: CategoryEditorProps) {
  const { t } = useTranslation('settings');
  const { t: common } = useTranslation();
  const errorText = useErrorText();
  const nameOf = useCategoryName();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const { error, isPending } = category ? update : create;

  const oldName = category ? nameOf(category) : '';
  const [name, setName] = useState(oldName);
  const [kind, setKind] = useState<Category['kind']>('expense');
  const [icon, setIcon] = useState(category?.icon ?? 'tag');
  const [showErrors, setShowErrors] = useState(false);
  const isNameMissing = name.trim() === '';

  const save = (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (isNameMissing || isPending) return;
    const options = { onSuccess: onClose };
    if (!category) create.mutate({ name, kind, icon }, options);
    else {
      // A default category stays translated until its name really changes.
      const changes = { icon, ...(name.trim() !== oldName && { name }) };
      update.mutate({ id: category.id, changes }, options);
    }
  };

  return (
    <Overlay
      title={category ? t('categories.edit') : t('categories.add')}
      onClose={onClose}
    >
      <form noValidate className={styles.form} onSubmit={save}>
        <TextField
          label={t('categories.name')}
          value={name}
          maxLength={100}
          autoComplete="off"
          error={
            showErrors && isNameMissing
              ? t('categories.nameMissing')
              : undefined
          }
          onChange={(event) => setName(event.target.value)}
        />
        {!category && (
          <SegmentedControl
            label={t('categories.kind')}
            value={kind}
            options={kinds.map((value) => ({
              value,
              label: t(`categories.${value}`),
            }))}
            onChange={setKind}
          />
        )}
        <IconPicker value={icon} onChange={setIcon} />
        {error && <FormError text={errorText(error)} />}
        <Button type="submit" disabled={isPending}>
          {category ? common('save') : t('categories.add')}
        </Button>
      </form>
      {category && (
        <ArchiveSection
          isArchived={category.archived}
          isPending={isPending}
          onChange={(archived) =>
            update.mutate(
              { id: category.id, changes: { archived } },
              { onSuccess: onClose },
            )
          }
        />
      )}
    </Overlay>
  );
}
