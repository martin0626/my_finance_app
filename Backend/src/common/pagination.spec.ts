import { cursorSchema, encodeCursor } from './pagination.js';

describe('cursor', () => {
  const position = {
    occurredOn: '2026-01-31',
    id: '01900000-0000-7000-8000-000000000000',
  };

  it('reads back what it wrote', () => {
    expect(cursorSchema.parse(encodeCursor(position))).toEqual(position);
  });

  it.each([
    '',
    'nonsense',
    Buffer.from('null').toString('base64url'),
    Buffer.from('["2026-01-31","1"]').toString('base64url'),
    encodeCursor({ ...position, occurredOn: '2026-02-31' }),
  ])('refuses "%s"', (cursor) => {
    expect(cursorSchema.safeParse(cursor).success).toBe(false);
  });
});
