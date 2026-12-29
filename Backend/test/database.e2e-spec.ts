import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/database/prisma.service.js';

describe('Database (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(() => moduleRef.close());

  it('gives a user a UUIDv7 and EUR by default, and one row per googleSub', async () => {
    const data = {
      googleSub: 'database-spec',
      email: 'database-spec@example.com',
      displayName: 'Database',
    };
    const user = await prisma.user.create({ data });

    expect(user.id[14]).toBe('7');
    expect(user.baseCurrency).toBe('EUR');
    await expect(prisma.user.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    });
  });
});
