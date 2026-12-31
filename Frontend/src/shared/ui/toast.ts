export interface Toast {
  id: number;
  /** Translated. */
  message: string;
  action?: { label: string; onPress: () => void };
  /** Stays until it is answered or another message comes. */
  isSticky?: boolean;
}

let current: Toast | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function set(next: Toast | null): void {
  current = next;
  for (const listener of listeners) listener();
}

/** Shows a short message. A new one replaces the old one. */
export const showToast = (toast: Omit<Toast, 'id'>): void =>
  set({ ...toast, id: ++lastId });

export const hideToast = (): void => set(null);

export const getToast = (): Toast | null => current;

export function subscribeToToast(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
