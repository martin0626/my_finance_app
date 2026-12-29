import { PrismaService } from '../src/database/prisma.service.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import { createSignedInUser } from './helpers/session.js';

describe('Database (e2e)', () => {
  let app: TestApp;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(() => app.close());

  it('gives a user a UUIDv7 and EUR by default, and one row per googleSub', async () => {
    const { user } = await createSignedInUser(app);

    expect(user.id[14]).toBe('7');
    expect(user.baseCurrency).toBe('EUR');
    await expect(
      prisma.user.create({
        data: {
          googleSub: user.googleSub,
          email: 'other@example.com',
          displayName: 'Other',
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('deletes the sessions of a deleted user', async () => {
    const { user } = await createSignedInUser(app);
    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.session.count({ where: { userId: user.id } })).toBe(0);
  });
});
