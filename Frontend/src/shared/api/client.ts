import createClient, { type Middleware } from 'openapi-fetch';
import { ApiError, toApiError } from './ApiError';
import type { paths } from './schema';

const middleware: Middleware = {
  onRequest({ request }) {
    // Read each time, because people travel while the app stays open.
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    request.headers.set('X-Timezone', timeZone);
  },
  async onResponse({ response }) {
    if (!response.ok) throw await toApiError(response);
  },
  onError({ error }) {
    // Leaving the page cancels its requests. That is not a failure.
    if (error instanceof DOMException && error.name === 'AbortError') return;
    return error instanceof ApiError ? error : new ApiError(0, 'network');
  },
};

/**
 * Every call either gives data or throws an ApiError. Only entities use it.
 * The session is a cookie that the browser sends by itself.
 */
export const api = createClient<paths>({ baseUrl: window.location.origin });

api.use(middleware);

/** The data of a call whose answer always has a body. */
export async function dataOf<Data>(
  call: Promise<{ data?: Data }>,
): Promise<Data> {
  const { data } = await call;
  if (data === undefined) throw new ApiError(0, 'unknown');
  return data;
}
