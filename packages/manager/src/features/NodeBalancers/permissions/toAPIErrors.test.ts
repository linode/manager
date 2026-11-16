import { describe, expect, it } from 'vitest';

import { toAPIErrors } from './toAPIErrors';

describe('toAPIErrors', () => {
  it('returns null when there is no error', () => {
    expect(toAPIErrors(null)).toBeNull();
  });

  it('keeps an Axios-style APIError array', () => {
    const errors = [{ reason: 'Not allowed.' }];

    expect(toAPIErrors(errors)).toEqual(errors);
  });

  it('unwraps the errors array attached to a ky HTTPError', () => {
    const error = Object.assign(new Error('Request failed'), {
      errors: [{ field: 'firewall_id', reason: 'Not found' }],
      status: 404,
    });

    expect(toAPIErrors(error)).toEqual([
      { field: 'firewall_id', reason: 'Not found' },
    ]);
  });

  it('uses the message from a non-HTTP Error', () => {
    expect(toAPIErrors(new Error('Network request failed'))).toEqual([
      { reason: 'Network request failed' },
    ]);
  });
});
