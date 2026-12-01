import { describe, expect, it } from 'vitest';

import { mapBackupsPermissionsFromLegacy } from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

const map = (isRestricted: boolean, account_access?: string) =>
  mapBackupsPermissionsFromLegacy({
    accessType: 'account',
    isRestricted,
    legacyPayload: {
      global: { account_access },
    } as unknown as LegacyGrantsResponse,
    permissionsToCheck: ['update_account_settings'],
  });

describe('mapBackupsPermissionsFromLegacy', () => {
  it('allows update_account_settings for an unrestricted user', () => {
    expect(map(false)).toEqual({ update_account_settings: true });
  });

  it('allows update_account_settings with account_access read_write', () => {
    expect(map(true, 'read_write')).toEqual({ update_account_settings: true });
  });

  it('denies update_account_settings with account_access read_only', () => {
    expect(map(true, 'read_only')).toEqual({ update_account_settings: false });
  });

  it('denies update_account_settings without account_access', () => {
    expect(map(true)).toEqual({ update_account_settings: false });
  });
});
