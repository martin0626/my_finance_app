import { Body, Controller, Get, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import request from 'supertest';
import { z } from 'zod';
import { DomainError } from '../src/common/domain-error.js';
import { ResponseSchema } from '../src/common/response-schema.decorator.js';
import { Public } from '../src/modules/auth/public.decorator.js';
import { createTestApp, type TestApp } from './helpers/app.js';

const bodySchema = z.object({ amountMinor: z.int() });

@Controller('probe')
@Public()
class ProbeController {
  @Post()
  create(@Body({ schema: bodySchema }) body: z.infer<typeof bodySchema>) {
    return body;
  }

  @Get('allowlist')
  @ResponseSchema(z.object({ id: z.string() }))
  allowlist() {
    return { id: 'a', googleSub: 'must-not-leak' };
  }

  @Get('conflict')
  conflict() {
    throw new DomainError('conflict', 'name_taken', 'Name is taken', { a: 1 });
  }

  @Get('crash')
  crash() {
    throw new Error('internal detail');
  }

  @Get('limited')
  @Throttle({ default: { limit: 1, ttl: 60_000 } })
  limited() {
    return {};
  }
}

describe('Shared HTTP setup (e2e)', () => {
  let app: TestApp;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(() => app.close());

  it('serves /health outside the API prefix, with security headers', async () => {
    const response = await http().get('/health').expect(200, { status: 'ok' });
    expect(response.headers).toHaveProperty('content-security-policy');
    expect(response.headers).not.toHaveProperty('x-powered-by');
  });

  it('validates input and reports which field is wrong', async () => {
    const { body } = await http()
      .post('/api/v1/probe')
      .set('Origin', 'http://localhost:5173')
      .send({ amountMinor: 1.5 })
      .expect(400);
    expect(body).toEqual({
      code: 'validation_failed',
      message: 'The request is not valid',
      details: [{ path: 'amountMinor', message: expect.any(String) }],
    });
  });

  it.each([undefined, 'https://evil.example', 'null'])(
    'refuses a state-changing request with Origin %s',
    async (origin) => {
      const pending = http().post('/api/v1/probe').send({ amountMinor: 1 });
      if (origin) pending.set('Origin', origin);
      const { body } = await pending.expect(403);
      expect(body).toMatchObject({ code: 'origin_not_allowed' });
    },
  );

  it('answers malformed JSON in the common error shape', async () => {
    const { body } = await http()
      .post('/api/v1/probe')
      .set('Origin', 'http://localhost:5173')
      .type('json')
      .send('{"a":')
      .expect(400);
    expect(body).toEqual({ code: 'bad_request', message: expect.any(String) });
  });

  it('sends only the fields in the response schema', async () => {
    await http().get('/api/v1/probe/allowlist').expect(200, { id: 'a' });
  });

  it('maps a domain error to its status', async () => {
    await http()
      .get('/api/v1/probe/conflict')
      .expect(409, {
        code: 'name_taken',
        message: 'Name is taken',
        details: { a: 1 },
      });
  });

  it('hides the cause of an unexpected error', async () => {
    await http().get('/api/v1/probe/crash').expect(500, {
      code: 'internal_error',
      message: 'Something went wrong',
    });
  });

  it('answers 404 for an unknown route', async () => {
    const { body } = await http().get('/api/v1/nope').expect(404);
    expect(body).toMatchObject({ code: 'not_found' });
  });

  it('limits the request rate', async () => {
    await http().get('/api/v1/probe/limited').expect(200);
    const { body } = await http().get('/api/v1/probe/limited').expect(429);
    expect(body).toMatchObject({ code: 'rate_limited' });
  });

  it('allows credentials for the frontend origin only', async () => {
    const response = await http()
      .get('/health')
      .set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('documents responses from the Zod schemas', async () => {
    const { body } = await http().get('/api/docs-json').expect(200);
    expect(
      body.paths['/health'].get.responses['200'].content['application/json']
        .schema,
    ).toMatchObject({ type: 'object', required: ['status'] });
  });
});
