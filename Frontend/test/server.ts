import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { createFakeApi, type FakeApi } from './fakeApi';

export { user } from './fakeApi';

export const apiUrl = (path: string) =>
  `${window.location.origin}/api/v1${path}`;

/** The body of a backend error. */
export const apiError = (status: number, code: string) =>
  HttpResponse.json({ code, message: `Developer text: ${code}` }, { status });

const answerWith = (getApi: () => FakeApi) =>
  http.all(apiUrl('/*'), async ({ request }) => {
    const text = await request.text();
    const { status, body } = getApi().handle({
      method: request.method,
      url: request.url,
      body: text ? JSON.parse(text) : undefined,
    });
    return body === undefined
      ? new HttpResponse(null, { status })
      : HttpResponse.json(body, { status });
  });

let api = createFakeApi();

/**
 * Starts over with this data, or that of the design. The setup file does it after
 * every test, so tests don't see each other's changes.
 */
export function startFakeApi(data?: Parameters<typeof createFakeApi>[0]) {
  api = createFakeApi(data);
  return api;
}

/** The network in tests: a signed-in user. A test overrides what it needs. */
export const server = setupServer(answerWith(() => api));
