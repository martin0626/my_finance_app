import { rememberReturnTo, takeReturnTo } from '.';

describe('the page to return to after sign-in', () => {
  beforeEach(() => sessionStorage.clear());

  it('is given once', () => {
    rememberReturnTo('/month?month=2026-11');
    expect(takeReturnTo()).toBe('/month?month=2026-11');
    expect(takeReturnTo()).toBeUndefined();
  });

  it.each([
    'https://evil.example/',
    '//evil.example',
    '/\\evil.example',
    '/.//evil.example',
    'javascript:alert(1)',
    '/sign-in',
    '',
    undefined,
  ])('is never %s', (value) => {
    rememberReturnTo(value);
    expect(takeReturnTo()).toBeUndefined();
  });
});
