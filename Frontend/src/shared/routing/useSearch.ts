import { useSearchParams } from 'react-router';
import type { z } from 'zod';

// Every field in the schema needs .optional().catch(undefined), so a bad link never breaks the page.
export function useSearch<
  Schema extends z.ZodType<Record<string, string | undefined>>,
>(schema: Schema) {
  const [params, setParams] = useSearchParams();
  const search = schema.parse(Object.fromEntries(params)) as z.output<Schema>;

  const setSearch = (
    changes: Partial<z.output<Schema>>,
    options?: { replace?: boolean },
  ) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (typeof value === 'string' && value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, options);

  return [search, setSearch] as const;
}
