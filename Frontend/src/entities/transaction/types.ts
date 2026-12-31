import type { components } from '@/shared/api';

export type Transaction = components['schemas']['Transaction'];
export type CreateTransaction = components['schemas']['CreateTransaction'];
export type UpdateTransaction = components['schemas']['UpdateTransaction'];
export type DailyTotals = components['schemas']['DailyTotals'];
export type FrequentExpense =
  components['schemas']['FrequentExpenses']['items'][number];
