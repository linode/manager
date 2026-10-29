import { describe, expect, it } from 'vitest';

import {
  getVPCPermittedEntityIdsFromLegacy,
  mapVPCPermissionsFromLegacy,
} from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

const grants = (
  overrides: {
    add_vpcs?: boolean;
    linode?: EntityGrant[];
    vpc?: EntityGrant[];
  } = {}
) =>
  ({
    global: { add_vpcs: overrides.add_vpcs ?? false },
    linode: overrides.linode ?? [],
    vpc: overrides.vpc ?? [],
  }) as unknown as LegacyGrantsResponse;

describe('mapVPCPermissionsFromLegacy', () => {
  it('allows every checked permission for an unrestricted user', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'vpc',
        entityId: 1,
        isRestricted: false,
        legacyPayload: grants(),
        permissionsToCheck: ['delete_vpc', 'update_vpc'],
      })
    ).toEqual({
      delete_vpc: true,
      update_vpc: true,
    });
  });

  it('maps create_vpc from the add_vpcs grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_vpcs: true }),
        permissionsToCheck: ['create_vpc'],
      })
    ).toEqual({ create_vpc: true });
  });

  it('denies create_vpc without the add_vpcs grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_vpcs: false }),
        permissionsToCheck: ['create_vpc'],
      })
    ).toEqual({ create_vpc: false });
  });

  it('allows VPC entity writes for a read_write grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'vpc',
        entityId: 4,
        isRestricted: true,
        legacyPayload: grants({
          vpc: [{ id: 4, permissions: 'read_write' }],
        }),
        permissionsToCheck: ['update_vpc', 'create_vpc_subnet', 'delete_vpc'],
      })
    ).toEqual({
      create_vpc_subnet: true,
      delete_vpc: true,
      update_vpc: true,
    });
  });

  it('denies VPC entity writes for a read_only grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'vpc',
        entityId: 4,
        isRestricted: true,
        legacyPayload: grants({
          vpc: [{ id: 4, permissions: 'read_only' }],
        }),
        permissionsToCheck: ['update_vpc'],
      })
    ).toEqual({ update_vpc: false });
  });

  it('allows Linode power actions for a read_write grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'linode',
        entityId: 9,
        isRestricted: true,
        legacyPayload: grants({
          linode: [{ id: 9, permissions: 'read_write' }],
        }),
        permissionsToCheck: ['reboot_linode', 'delete_linode'],
      })
    ).toEqual({
      delete_linode: true,
      reboot_linode: true,
    });
  });

  it('denies update_linode for a read_only Linode grant', () => {
    expect(
      mapVPCPermissionsFromLegacy({
        accessType: 'linode',
        entityId: 9,
        isRestricted: true,
        legacyPayload: grants({
          linode: [{ id: 9, permissions: 'read_only' }],
        }),
        permissionsToCheck: ['update_linode'],
      })
    ).toEqual({ update_linode: false });
  });
});

describe('getVPCPermittedEntityIdsFromLegacy', () => {
  it('returns read_write Linode ids for update_linode', () => {
    expect(
      getVPCPermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: true,
        legacyPayload: grants({
          linode: [
            { id: 1, permissions: 'read_write' },
            { id: 2, permissions: 'read_only' },
          ],
        }),
        permission: 'update_linode',
      })
    ).toEqual([1]);
  });

  it('returns read_write Linode ids for delete_linode', () => {
    expect(
      getVPCPermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: true,
        legacyPayload: grants({
          linode: [
            { id: 3, permissions: 'read_write' },
            { id: 4, permissions: 'read_only' },
          ],
        }),
        permission: 'delete_linode',
      })
    ).toEqual([3]);
  });

  it('returns no ids for a VPC entity list', () => {
    expect(
      getVPCPermittedEntityIdsFromLegacy({
        entityType: 'vpc',
        isRestricted: true,
        legacyPayload: grants({
          vpc: [{ id: 8, permissions: 'read_write' }],
        }),
        permission: 'update_vpc',
      })
    ).toEqual([]);
  });
});
