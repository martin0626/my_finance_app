import type { NewCategory } from './categories.repository.js';

/** What a new user starts with, in the order the app shows them. */
export const DEFAULT_CATEGORIES: readonly NewCategory[] = [
  {
    kind: 'expense',
    defaultKey: 'groceries',
    name: 'Groceries',
    icon: 'basket',
  },
  {
    kind: 'expense',
    defaultKey: 'eating_out',
    name: 'Eating out',
    icon: 'cup',
  },
  { kind: 'expense', defaultKey: 'transport', name: 'Transport', icon: 'bus' },
  {
    kind: 'expense',
    defaultKey: 'home_and_bills',
    name: 'Home and bills',
    icon: 'house',
  },
  { kind: 'expense', defaultKey: 'shopping', name: 'Shopping', icon: 'bag' },
  { kind: 'expense', defaultKey: 'health', name: 'Health', icon: 'heart' },
  { kind: 'income', defaultKey: 'salary', name: 'Salary', icon: 'briefcase' },
  { kind: 'income', defaultKey: 'gift', name: 'Gift', icon: 'gift' },
  {
    kind: 'income',
    defaultKey: 'other_income',
    name: 'Other income',
    icon: 'coins',
  },
];
