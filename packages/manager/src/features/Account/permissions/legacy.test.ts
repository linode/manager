import { describe, expect, it } from 'vitest';

import { ACCOUNT_PERMISSIONS } from './catalog';
import { mapAccountPermissionsFromLegacy } from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

const grants = (global: Record<string, unknown> = {}) =>
  ({ global }) as unknown as LegacyGrantsResponse;

const map = (isRestricted: boolean, global?: Record<string, unknown>) =>
  mapAccountPermissionsFromLegacy({
    accessType: 'account',
    isRestricted,
    legacyPayload: grants(global),
    permissionsToCheck: ACCOUNT_PERMISSIONS,
  });

describe('mapAccountPermissionsFromLegacy', () => {
  it('allows every permission for an unrestricted user', () => {
    const result = map(false);

    expect(Object.values(result).every(Boolean)).toBe(true);
    expect(Object.keys(result)).toEqual([...ACCOUNT_PERMISSIONS]);
  });

  it('allows reads and writes with account_access read_write, except list_account_logins', () => {
    expect(map(true, { account_access: 'read_write' })).toEqual({
      cancel_account: true,
      enable_managed: true,
      list_account_logins: false,
      list_volume_quotas: true,
      make_billing_payment: true,
      update_account_settings: true,
      view_account_settings: true,
      view_volume_quota_usage: true,
    });
  });

  it('allows only reads with account_access read_only', () => {
    expect(map(true, { account_access: 'read_only' })).toEqual({
      cancel_account: false,
      enable_managed: false,
      list_account_logins: false,
      list_volume_quotas: true,
      make_billing_payment: false,
      update_account_settings: false,
      view_account_settings: true,
      view_volume_quota_usage: true,
    });
  });

  it('denies everything without account_access', () => {
    expect(Object.values(map(true)).some(Boolean)).toBe(false);
  });

  it('allows cancel_account from the cancel_account grant alone', () => {
    const result = map(true, { cancel_account: true });

    expect(result.cancel_account).toBe(true);
    expect(result.update_account_settings).toBe(false);
  });

  it('denies every permission for a non-account access type', () => {
    expect(
      mapAccountPermissionsFromLegacy({
        // @ts-expect-error exercising the runtime guard
        accessType: 'linode',
        isRestricted: false,
        legacyPayload: grants(),
        permissionsToCheck: ['update_account_settings'],
      })
    ).toEqual({ update_account_settings: false });
  });
});
