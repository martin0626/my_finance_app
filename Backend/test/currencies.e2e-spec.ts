import request from 'supertest';
import { PrismaService } from '../src/database/prisma.service.js';
import { convertAmount } from '../src/modules/currencies/conversion.js';
import { createTestApp, type TestApp } from './helpers/app.js';
import { createSignedInUser } from './helpers/session.js';

describe('Currencies (e2e)', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('lists the seeded currencies to a signed-in user only', async () => {
    const http = request(app.getHttpServer());
    await http.get('/api/v1/currencies').expect(401);

    const { cookie } = await createSignedInUser(app);
    const { body } = await http
      .get('/api/v1/currencies')
      .set('Cookie', cookie)
      .expect(200);
    expect(body.items.map(({ code }: { code: string }) => code)).toEqual([
      'BGN',
      'CHF',
      'EUR',
      'GBP',
      'USD',
    ]);
    expect(body.items[2]).toEqual({ code: 'EUR', name: 'Euro', minorUnit: 2 });

    // Every seeded currency also needs a rate.
    for (const currency of body.items) {
      expect(convertAmount(10_000, currency, body.items[2])).toBeGreaterThan(0);
    }
  });

  it('refuses a base currency that does not exist', async () => {
    const { user } = await createSignedInUser(app);
    await expect(
      app.get(PrismaService).user.update({
        where: { id: user.id },
        data: { baseCurrency: 'XXX' },
      }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });
});
