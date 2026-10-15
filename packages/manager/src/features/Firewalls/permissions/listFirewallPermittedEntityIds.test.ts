import { describe, expect, it } from 'vitest';

import { entityIdsFromPermissionPayload } from './listFirewallPermittedEntityIds';

describe('entityIdsFromPermissionPayload', () => {
  it('reads ids from a paginated payload', () => {
    expect(
      entityIdsFromPermissionPayload({
        data: [
          { id: 4, label: 'nb', type: 'nodebalancer' },
          { id: '12', label: 'linode', type: 'linode' },
        ],
        page: 1,
        pages: 1,
        results: 2,
      })
    ).toEqual([4, 12]);
  });

  it('reads ids from a bare array', () => {
    expect(
      entityIdsFromPermissionPayload([
        { id: 8, label: 'linode-1', type: 'linode' },
      ])
    ).toEqual([8]);
  });

  it('treats an empty array as no permitted entities', () => {
    expect(entityIdsFromPermissionPayload([])).toEqual([]);
  });

  it('treats a missing data list as no permitted entities', () => {
    expect(entityIdsFromPermissionPayload({ data: null })).toEqual([]);
  });
});
