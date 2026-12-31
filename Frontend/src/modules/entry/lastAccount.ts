import { readStored, store } from '@/shared/lib/storage';

// Most people pay from the same account, so the next expense starts with it.
const STORAGE_KEY = 'lastAccount';

export const getLastAccount = (): string | null => readStored(STORAGE_KEY);

export const setLastAccount = (id: string): void => store(STORAGE_KEY, id);
