import { describe, expect, it } from 'vitest';

import {
  getVolumePermittedEntityIdsFromLegacy,
  mapVolumePermissionsFromLegacy,
} from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

const grants = (
  overrides: {
    add_volumes?: boolean;
    linode?: EntityGrant[];
    volume?: EntityGrant[];
  } = {}
) =>
  ({
    global: { add_volumes: overrides.add_volumes ?? false },
    linode: overrides.linode ?? [],
    volume: overrides.volume ?? [],
  }) as unknown as LegacyGrantsResponse;

describe('mapVolumePermissionsFromLegacy', () => {
  it('allows every checked permission for an unrestricted user', () => {
    expect(
      mapVolumePermissionsFromLegacy({
        accessType: 'volume',
        entityId: 1,
        isRestricted: false,
        legacyPayload: grants(),
        permissionsToCheck: ['delete_volume', 'update_volume'],
      })
    ).toEqual({
      delete_volume: true,
      update_volume: true,
    });
  });

  it('maps create_volume from the add_volumes grant', () => {
    expect(
      mapVolumePermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_volumes: true }),
        permissionsToCheck: ['create_volume', 'is_account_admin'],
      })
    ).toEqual({ create_volume: true, is_account_admin: false });
  });

  it('denies create_volume without the add_volumes grant', () => {
    expect(
      mapVolumePermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_volumes: false }),
        permissionsToCheck: ['create_volume'],
      })
    ).toEqual({ create_volume: false });
  });

  it('allows volume writes and view for a read_write grant', () => {
    expect(
      mapVolumePermissionsFromLegacy({
        accessType: 'volume',
        entityId: 4,
        isRestricted: true,
        legacyPayload: grants({
          volume: [{ id: 4, permissions: 'read_write' }],
        }),
        permissionsToCheck: ['update_volume', 'view_volume', 'delete_volume'],
      })
    ).toEqual({
      delete_volume: true,
      update_volume: true,
      view_volume: true,
    });
  });

  it('allows view_volume and denies writes for a read_only grant', () => {
    expect(
      mapVolumePermissionsFromLegacy({
        accessType: 'volume',
        entityId: 4,
        isRestricted: true,
        legacyPayload: grants({
          volume: [{ id: 4, permissions: 'read_only' }],
        }),
        permissionsToCheck: ['update_volume', 'view_volume'],
      })
    ).toEqual({
      update_volume: false,
      view_volume: true,
    });
  });

  it('denies update_linode for a read_only Linode grant', () => {
    expect(
      mapVolumePermissionsFromLegacy({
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

describe('getVolumePermittedEntityIdsFromLegacy', () => {
  it('returns read_write volume ids for attach_volume', () => {
    expect(
      getVolumePermittedEntityIdsFromLegacy({
        entityType: 'volume',
        isRestricted: true,
        legacyPayload: grants({
          volume: [
            { id: 1, permissions: 'read_write' },
            { id: 2, permissions: 'read_only' },
          ],
        }),
        permission: 'attach_volume',
      })
    ).toEqual([1]);
  });

  it('returns read_write Linode ids for update_linode', () => {
    expect(
      getVolumePermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: true,
        legacyPayload: grants({
          linode: [
            { id: 8, permissions: 'read_write' },
            { id: 9, permissions: 'read_only' },
          ],
        }),
        permission: 'update_linode',
      })
    ).toEqual([8]);
  });
});
