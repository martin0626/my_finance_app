import { type ComponentProps, useId } from 'react';
import { Icon } from './Icon';
import styles from './Select.module.scss';

interface SelectProps extends Omit<
  ComponentProps<'select'>,
  'children' | 'className' | 'id' | 'multiple'
> {
  label: string;
  /** Where the design shows no label. Screen readers still read it. */
  isLabelHidden?: boolean;
  options: readonly { value: string; label: string }[];
}

/** The browser's own select, because phones show it as a familiar full list. */
export function Select({
  label,
  isLabelHidden = false,
  options,
  ...props
}: SelectProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label
        htmlFor={id}
        className={isLabelHidden ? styles.hiddenLabel : styles.label}
      >
        {label}
      </label>
      <div className={styles.box}>
        <select {...props} id={id} className={styles.select}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className={styles.arrow}>
          <Icon name="chevron-down" size={18} />
        </span>
      </div>
    </div>
  );
}
