import { describe, expect, it } from 'vitest';

import { BILLING_ACCOUNT_PERMISSIONS } from './catalog';
import { mapBillingPermissionsFromLegacy } from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

const map = (isRestricted: boolean, accountAccess?: string) =>
  mapBillingPermissionsFromLegacy({
    accessType: 'account',
    isRestricted,
    legacyPayload: {
      global: { account_access: accountAccess },
    } as unknown as LegacyGrantsResponse,
    permissionsToCheck: BILLING_ACCOUNT_PERMISSIONS,
  });

const READ_PERMISSIONS = [
  'list_billing_invoices',
  'list_billing_payments',
  'list_invoice_items',
];

describe('mapBillingPermissionsFromLegacy', () => {
  it('allows every permission for an unrestricted user', () => {
    expect(Object.values(map(false)).every(Boolean)).toBe(true);
  });

  it('allows every permission with account_access read_write', () => {
    expect(Object.values(map(true, 'read_write')).every(Boolean)).toBe(true);
  });

  it('allows only the list permissions with account_access read_only', () => {
    const result = map(true, 'read_only');

    for (const permission of BILLING_ACCOUNT_PERMISSIONS) {
      expect(result[permission]).toBe(READ_PERMISSIONS.includes(permission));
    }
  });

  it('denies every permission without account_access', () => {
    expect(Object.values(map(true)).some(Boolean)).toBe(false);
  });

  it('keeps contact updates gated on update_account and acknowledge_account_agreement', () => {
    const result = map(true, 'read_only');

    expect(result.update_account).toBe(false);
    expect(result.acknowledge_account_agreement).toBe(false);
  });
});
