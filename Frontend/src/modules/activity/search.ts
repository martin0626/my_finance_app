import { z } from 'zod';

export const activityTypes = ['spending', 'income'] as const;

export const activitySearch = z.object({
  type: z.enum(activityTypes).optional().catch(undefined),
  /** The API searches at most 100 characters. */
  q: z.string().trim().max(100).optional().catch(undefined),
});
