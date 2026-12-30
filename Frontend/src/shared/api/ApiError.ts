import { z } from 'zod';

/** What every failed request ends in, also when there was no answer at all. */
export class ApiError extends Error {
  /** 0 when the request never got an answer. */
  readonly status: number;
  /** Stable and machine-readable. `useErrorText` turns it into a sentence. */
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, details?: unknown) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const isUnauthenticated = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 401;

// The backend also sends a `message`. It is English and for developers, so it is
// left out here and can't reach the user by accident.
const errorBodySchema = z.object({
  code: z.string(),
  details: z.unknown().optional(),
});

/** Also handles answers that aren't ours, such as an HTML page from a proxy. */
export async function toApiError(response: Response): Promise<ApiError> {
  const body = errorBodySchema.safeParse(
    await response.json().catch(() => undefined),
  );
  return body.success
    ? new ApiError(response.status, body.data.code, body.data.details)
    : new ApiError(response.status, 'unknown');
}
