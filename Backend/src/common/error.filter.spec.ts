import { describeUnexpectedError } from './error.filter.js';

describe('describeUnexpectedError', () => {
  it('leaves the message out of database errors', () => {
    const error = Object.assign(new Error('Failing row: note "secret gift"'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2004',
    });

    const described = describeUnexpectedError(error);

    expect(described).toMatchObject({
      type: 'PrismaClientKnownRequestError',
      code: 'P2004',
    });
    expect(JSON.stringify(described)).not.toContain('secret gift');
  });

  it('keeps the message of other errors', () => {
    expect(describeUnexpectedError(new TypeError('x is undefined'))).toEqual(
      expect.objectContaining({ type: 'TypeError', message: 'x is undefined' }),
    );
  });
});
