import { describe, expect, it } from 'vitest';

import {
  getFirewallPermittedEntityIdsFromLegacy,
  mapFirewallPermissionsFromLegacy,
} from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

type GrantLevel = 'read_only' | 'read_write' | null;

interface EntityGrant {
  id: number;
  permissions: GrantLevel;
}

const grants = (
  overrides: {
    add_firewalls?: boolean;
    firewall?: EntityGrant[];
    linode?: EntityGrant[];
    nodebalancer?: EntityGrant[];
  } = {}
) =>
  ({
    firewall: overrides.firewall ?? [],
    global: { add_firewalls: overrides.add_firewalls ?? false },
    linode: overrides.linode ?? [],
    nodebalancer: overrides.nodebalancer ?? [],
  }) as unknown as LegacyGrantsResponse;

describe('mapFirewallPermissionsFromLegacy', () => {
  it('allows every checked permission for an unrestricted user', () => {
    expect(
      mapFirewallPermissionsFromLegacy({
        accessType: 'firewall',
        entityId: 1,
        isRestricted: false,
        legacyPayload: grants(),
        permissionsToCheck: ['delete_firewall', 'update_firewall'],
      })
    ).toEqual({
      delete_firewall: true,
      update_firewall: true,
    });
  });

  it('maps create_firewall from the add_firewalls grant', () => {
    expect(
      mapFirewallPermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_firewalls: true }),
        permissionsToCheck: ['create_firewall'],
      })
    ).toEqual({ create_firewall: true });
  });

  it('denies create_firewall without the add_firewalls grant', () => {
    expect(
      mapFirewallPermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants({ add_firewalls: false }),
        permissionsToCheck: ['create_firewall'],
      })
    ).toEqual({ create_firewall: false });
  });

  it('allows firewall entity writes for a read_write grant', () => {
    expect(
      mapFirewallPermissionsFromLegacy({
        accessType: 'firewall',
        entityId: 4,
        isRestricted: true,
        legacyPayload: grants({
          firewall: [{ id: 4, permissions: 'read_write' }],
        }),
        permissionsToCheck: ['update_firewall_rules', 'delete_firewall_device'],
      })
    ).toEqual({
      delete_firewall_device: true,
      update_firewall_rules: true,
    });
  });

  it('denies firewall entity writes for a read_only grant', () => {
    expect(
      mapFirewallPermissionsFromLegacy({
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

describe('getFirewallPermittedEntityIdsFromLegacy', () => {
  it('returns read_write linode ids for apply_linode_firewalls', () => {
    expect(
      getFirewallPermittedEntityIdsFromLegacy({
        entityType: 'linode',
        isRestricted: true,
        legacyPayload: grants({
          linode: [
            { id: 1, permissions: 'read_write' },
            { id: 2, permissions: 'read_only' },
          ],
        }),
        permission: 'apply_linode_firewalls',
      })
    ).toEqual([1]);
  });

  it('returns read_write nodebalancer ids for update_nodebalancer', () => {
    expect(
      getFirewallPermittedEntityIdsFromLegacy({
        entityType: 'nodebalancer',
        isRestricted: true,
        legacyPayload: grants({
          nodebalancer: [
            { id: 3, permissions: 'read_write' },
            { id: 4, permissions: null },
          ],
        }),
        permission: 'update_nodebalancer',
      })
    ).toEqual([3]);
  });
});
