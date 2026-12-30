import { renderHook } from '@testing-library/react';
import { ApiError, useErrorText } from '.';

it('gives known errors their own text and all others the general one', () => {
  const { result } = renderHook(() => useErrorText());
  const text = result.current;
  expect(text(new ApiError(0, 'network'))).toMatch(/^No connection/);
  const general = 'Something went wrong. Try again.';
  expect(text(new ApiError(500, 'internal_error'))).toBe(general);
  expect(text(new Error('Cannot read properties of undefined'))).toBe(general);
});
