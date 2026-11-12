import { describe, expect, it } from 'vitest';

import { ENTITY_TRANSFER_ACCOUNT_PERMISSIONS } from './catalog';
import { mapEntityTransferPermissionsFromLegacy } from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

const map = (isRestricted: boolean) =>
  mapEntityTransferPermissionsFromLegacy({
    accessType: 'account',
    isRestricted,
    legacyPayload: { global: {} } as unknown as LegacyGrantsResponse,
    permissionsToCheck: ENTITY_TRANSFER_ACCOUNT_PERMISSIONS,
  });

describe('mapEntityTransferPermissionsFromLegacy', () => {
  it('allows every permission for an unrestricted user', () => {
    expect(map(false)).toEqual({
      accept_service_transfer: true,
      cancel_service_transfer: true,
      create_service_transfer: true,
    });
  });

  it('denies every permission for a restricted user', () => {
    expect(map(true)).toEqual({
      accept_service_transfer: false,
      cancel_service_transfer: false,
      create_service_transfer: false,
    });
  });
});
