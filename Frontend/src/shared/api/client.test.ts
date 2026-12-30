import { http, HttpResponse } from 'msw';
import { apiError, apiUrl, server, user } from '../../../test/server';
import { api, ApiError } from '.';

const getMe = () => api.GET('/api/v1/auth/me');

describe('api', () => {
  it("sends the browser's time zone and returns the data", async () => {
    let timeZone: string | null = null;
    server.use(
      http.get(apiUrl('/auth/me'), ({ request }) => {
        timeZone = request.headers.get('X-Timezone');
        return HttpResponse.json(user);
      }),
    );
    const { data } = await getMe();
    expect(data).toEqual(user);
    expect(timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('throws the status and code of a backend error, without its message', async () => {
    server.use(
      http.get(apiUrl('/auth/me'), () => apiError(401, 'unauthenticated')),
    );
    const error = await getMe().catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, code: 'unauthenticated' });
    expect(String(error)).not.toContain('Developer text');
  });

  it('throws for an answer that is not from our backend', async () => {
    server.use(
      http.get(apiUrl('/auth/me'), () =>
        HttpResponse.html('<h1>Bad gateway</h1>', { status: 502 }),
      ),
    );
    await expect(getMe()).rejects.toMatchObject({
      status: 502,
      code: 'unknown',
    });
  });

  it('throws when there is no connection', async () => {
    server.use(http.get(apiUrl('/auth/me'), () => HttpResponse.error()));
    await expect(getMe()).rejects.toMatchObject({ status: 0, code: 'network' });
  });
});
