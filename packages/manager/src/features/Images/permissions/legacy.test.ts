import { describe, expect, it } from 'vitest';

import {
  getImagePermittedEntityIdsFromLegacy,
  mapImagePermissionsFromLegacy,
} from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

const grants = (
  overrides: {
    add_images?: boolean;
    add_linodes?: boolean;
    image?: EntityGrant[];
    linode?: EntityGrant[];
  } = {}
) =>
  ({
    global: {
      add_images: overrides.add_images ?? false,
      add_linodes: overrides.add_linodes ?? false,
    },
    image: overrides.image ?? [],
    linode: overrides.linode ?? [],
  }) as unknown as LegacyGrantsResponse;

describe('mapImagePermissionsFromLegacy', () => {
  it('allows every checked permission for an unrestricted user', () => {
    expect(
      mapImagePermissionsFromLegacy({
        accessType: 'account',
        isRestricted: false,
        legacyPayload: grants(),
        permissionsToCheck: ['create_image', 'is_account_admin'],
      })
    ).toEqual({ create_image: true, is_account_admin: true });
  });

  it('maps account permissions from the global grants', () => {
    expect(
      mapImagePermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_images: true }),
        permissionsToCheck: [
          'create_image',
          'upload_image',
          'create_linode',
          'is_account_admin',
        ],
      })
    ).toEqual({
      create_image: true,
      create_linode: false,
      is_account_admin: false,
      upload_image: true,
    });
  });

  it('matches image grants by the numeric part of a prefixed image id', () => {
    const payload = grants({ image: [{ id: 123, permissions: 'read_write' }] });

    expect(
      mapImagePermissionsFromLegacy({
        accessType: 'image',
        entityId: 'private/123',
        isRestricted: true,
        legacyPayload: payload,
        permissionsToCheck: ['update_image', 'delete_image', 'replicate_image'],
      })
    ).toEqual({
      delete_image: true,
      replicate_image: true,
      update_image: true,
    });
  });

  it('denies image permissions with read_only access', () => {
    expect(
      mapImagePermissionsFromLegacy({
        accessType: 'image',
        entityId: 'private/123',
        isRestricted: true,
        legacyPayload: grants({
          image: [{ id: 123, permissions: 'read_only' }],
        }),
        permissionsToCheck: ['update_image'],
      })
    ).toEqual({ update_image: false });
  });
});

describe('getImagePermittedEntityIdsFromLegacy', () => {
  const payload = grants({
    linode: [
      { id: 1, permissions: 'read_write' },
      { id: 2, permissions: 'read_only' },
    ],
  });

  it('returns only read_write Linodes for a restricted user', () => {
    expect(
      getImagePermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: true,
        legacyPayload: payload,
        permission: 'rebuild_linode',
      })
    ).toEqual([1]);
  });

  it('returns every Linode for an unrestricted user', () => {
    expect(
      getImagePermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: false,
        legacyPayload: payload,
        permission: 'update_linode',
      })
    ).toEqual([1, 2]);
  });
});
