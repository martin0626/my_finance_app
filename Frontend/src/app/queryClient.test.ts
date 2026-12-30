import { userQueries } from '@/entities/user';
import { ApiError } from '@/shared/api';
import { createQueryClient } from './queryClient';

const failWith = (client: ReturnType<typeof createQueryClient>, e: unknown) => {
  const queryFn = vi.fn(() => Promise.reject(e));
  return {
    queryFn,
    done: client
      .fetchQuery({
        queryKey: ['test'],
        queryFn,
        retry: client.getDefaultOptions().queries?.retry ?? false,
        retryDelay: 0,
      })
      .catch(() => undefined),
  };
};

describe('queryClient', () => {
  it('reports an ended session once, without trying again', async () => {
    const onUnauthenticated = vi.fn();
    const client = createQueryClient(onUnauthenticated);
    const { queryFn, done } = failWith(
      client,
      new ApiError(401, 'unauthenticated'),
    );
    await done;
    expect(queryFn).toHaveBeenCalledOnce();
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  it('tries again when the server or the connection fails, but stays signed in', async () => {
    const onUnauthenticated = vi.fn();
    const client = createQueryClient(onUnauthenticated);
    const { queryFn, done } = failWith(client, new ApiError(0, 'network'));
    await done;
    expect(queryFn).toHaveBeenCalledTimes(3);
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it('loads the signed-in user', async () => {
    const client = createQueryClient(vi.fn());
    await expect(client.fetchQuery(userQueries.me())).resolves.toMatchObject({
      displayName: 'Maria Petrova',
    });
  });
});
