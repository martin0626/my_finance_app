import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Options } from 'pino-http';
import type { Env } from '../config/env.schema.js';

interface SerializedRequest {
  id: unknown;
  method: string;
  url: string;
}

/**
 * Logs an allowlist of request fields, so headers, cookies, bodies and query
 * strings (the sign-in callback has the authorization code there) never reach
 * the log. `redact` covers objects that code logs by hand.
 */
export const createLoggerOptions = (
  nodeEnv: Env['NODE_ENV'],
): Options<IncomingMessage, ServerResponse> => ({
  level: nodeEnv === 'test' ? 'silent' : 'info',
  autoLogging: { ignore: (req) => req.url === '/health' },
  serializers: {
    req: ({ id, method, url }: SerializedRequest) => ({
      id,
      method,
      url: url.split('?')[0],
    }),
    res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
  },
  redact: {
    paths: [
      'cookie',
      'authorization',
      'token',
      'tokenHash',
      'amountMinor',
      'balanceMinor',
      'note',
    ].flatMap((key) => [key, `*.${key}`]),
    censor: '[redacted]',
  },
});
