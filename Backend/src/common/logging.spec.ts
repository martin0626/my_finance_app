import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Writable } from 'node:stream';
import { pinoHttp } from 'pino-http';
import { createLoggerOptions } from './logging.js';

describe('request logging', () => {
  it('never writes cookies, tokens, query strings, amounts or notes', async () => {
    let output = '';
    const stream = new Writable({
      write(chunk: Buffer, _encoding, done) {
        output += chunk.toString();
        done();
      },
    });
    const middleware = pinoHttp(createLoggerOptions('production'), stream);
    const server = createServer((req, res) => {
      middleware(req, res);
      req.log.info({
        token: 'secret-token',
        transaction: { amountMinor: 987654, note: 'secret-note' },
      });
      res.setHeader('set-cookie', 'session=secret-set-cookie');
      res.end();
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;

    await fetch(`http://127.0.0.1:${port}/callback?code=secret-code`, {
      headers: {
        cookie: 'session=secret-cookie',
        authorization: 'Bearer secret-bearer',
      },
    });
    await new Promise((resolve) => server.close(resolve));

    expect(output).toContain('"url":"/callback"');
    expect(output).toContain('"statusCode":200');
    expect(output).not.toMatch(/secret|987654/);
  });
});
