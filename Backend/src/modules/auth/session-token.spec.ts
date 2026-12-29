import { createSessionToken, hashSessionToken } from './session-token.js';

describe('session token', () => {
  it('is different every time and cookie safe', () => {
    const token = createSessionToken();
    expect(token).toMatch(/^[\w-]{43}$/);
    expect(createSessionToken()).not.toBe(token);
  });

  it('hashes to the same value for the same token, without containing it', () => {
    expect(hashSessionToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});
