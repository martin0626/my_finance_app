import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { testEnv } from '../test-env.js';

interface Claims {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
}

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

const newKey = () => generateKeyPairSync('rsa', { modulusLength: 2048 });

/** A small OpenID provider that signs real tokens and enforces PKCE. */
export async function startFakeOidcProvider() {
  const { privateKey, publicKey } = newKey();
  const strangerKey = newKey().privateKey;
  const grants = new Map<string, { idToken: string; challenge: string }>();
  let issuer = '';

  const server = createServer((request, response) => {
    const json = (status: number, body: object) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };

    if (request.url === '/.well-known/openid-configuration') {
      json(200, {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        jwks_uri: `${issuer}/jwks`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
      });
    } else if (request.url === '/jwks') {
      const jwk = publicKey.export({ format: 'jwk' });
      json(200, { keys: [{ ...jwk, kid: 'key', alg: 'RS256', use: 'sig' }] });
    } else if (request.url === '/token') {
      let raw = '';
      request.on('data', (chunk: Buffer) => (raw += chunk.toString()));
      request.on('end', () => {
        const form = new URLSearchParams(raw);
        const code = form.get('code') ?? '';
        const grant = grants.get(code);
        grants.delete(code);
        const challenge = createHash('sha256')
          .update(form.get('code_verifier') ?? '')
          .digest('base64url');
        if (
          grant?.challenge !== challenge ||
          form.get('client_secret') !== testEnv.GOOGLE_CLIENT_SECRET ||
          form.get('redirect_uri') !== testEnv.GOOGLE_REDIRECT_URI
        ) {
          json(400, { error: 'invalid_grant' });
          return;
        }
        json(200, {
          access_token: randomUUID(),
          token_type: 'Bearer',
          expires_in: 300,
          id_token: grant.idToken,
        });
      });
    } else {
      json(404, {});
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    issuer: new URL(issuer),

    /** The user approves on the provider's page. Returns the callback query. */
    approve(
      authorizationUrl: string,
      claims: Claims,
      { nonce, forged = false }: { nonce?: string; forged?: boolean } = {},
    ): { code: string; state: string } {
      const { searchParams } = new URL(authorizationUrl);
      const now = Math.floor(Date.now() / 1000);
      const unsigned = [
        encode({ alg: 'RS256', kid: 'key' }),
        encode({
          iss: issuer,
          aud: testEnv.GOOGLE_CLIENT_ID,
          iat: now,
          exp: now + 300,
          nonce: nonce ?? searchParams.get('nonce'),
          ...claims,
        }),
      ].join('.');
      const signature = sign(
        'RSA-SHA256',
        Buffer.from(unsigned),
        forged ? strangerKey : privateKey,
      ).toString('base64url');

      const code = randomUUID();
      grants.set(code, {
        idToken: `${unsigned}.${signature}`,
        challenge: searchParams.get('code_challenge') ?? '',
      });
      return { code, state: searchParams.get('state') ?? '' };
    },

    stop: () => new Promise((resolve) => server.close(resolve)),
  };
}
