import type { NewCategory } from './categories.repository.js';

/** What a new user starts with. "Other" is for what fits nowhere else. */
export const DEFAULT_CATEGORIES: readonly NewCategory[] = [
  { kind: 'expense', name: 'Groceries' },
  { kind: 'expense', name: 'Eating out' },
  { kind: 'expense', name: 'Housing' },
  { kind: 'expense', name: 'Utilities' },
  { kind: 'expense', name: 'Transport' },
  { kind: 'expense', name: 'Health' },
  { kind: 'expense', name: 'Shopping' },
  { kind: 'expense', name: 'Entertainment' },
  { kind: 'expense', name: 'Travel' },
  { kind: 'expense', name: 'Other' },
  { kind: 'income', name: 'Salary' },
  { kind: 'income', name: 'Gifts' },
  { kind: 'income', name: 'Interest' },
  { kind: 'income', name: 'Other' },
];
