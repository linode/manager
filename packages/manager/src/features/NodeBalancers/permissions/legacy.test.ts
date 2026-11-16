import { describe, expect, it } from 'vitest';

import {
  getNodeBalancerPermittedEntityIdsFromLegacy,
  mapNodeBalancerPermissionsFromLegacy,
} from './legacy';

import type { LegacyGrantsResponse } from '@akamai/compute-ui-core/grants/types';

const grants = (overrides: Record<string, unknown> = {}) =>
  ({
    firewall: [{ id: 5, permissions: 'read_write' }],
    global: { add_firewalls: true, add_nodebalancers: false },
    nodebalancer: [
      { id: 1, permissions: 'read_write' },
      { id: 2, permissions: 'read_only' },
    ],
    ...overrides,
  }) as unknown as LegacyGrantsResponse;

describe('mapNodeBalancerPermissionsFromLegacy', () => {
  it('allows every checked permission for an unrestricted user', () => {
    expect(
      mapNodeBalancerPermissionsFromLegacy({
        accessType: 'nodebalancer',
        entityId: 99,
        isRestricted: false,
        legacyPayload: grants({ nodebalancer: [] }),
        permissionsToCheck: ['update_nodebalancer', 'delete_nodebalancer'],
      })
    ).toEqual({ delete_nodebalancer: true, update_nodebalancer: true });
  });

  it('maps account permissions from global grants', () => {
    expect(
      mapNodeBalancerPermissionsFromLegacy({
        accessType: 'account',
        isRestricted: true,
        legacyPayload: grants(),
        permissionsToCheck: ['create_firewall', 'create_nodebalancer'],
      })
    ).toEqual({ create_firewall: true, create_nodebalancer: false });
  });

  it('requires read_write on the NodeBalancer', () => {
    const check = (entityId: number) =>
      mapNodeBalancerPermissionsFromLegacy({
        accessType: 'nodebalancer',
        entityId,
        isRestricted: true,
        legacyPayload: grants(),
        permissionsToCheck: ['update_nodebalancer'],
      });

    expect(check(1)).toEqual({ update_nodebalancer: true });
    expect(check(2)).toEqual({ update_nodebalancer: false });
    expect(check(3)).toEqual({ update_nodebalancer: false });
  });

  it('requires read_write on the firewall for device removal', () => {
    expect(
      mapNodeBalancerPermissionsFromLegacy({
        accessType: 'firewall',
        entityId: 5,
        isRestricted: true,
        legacyPayload: grants(),
        permissionsToCheck: ['delete_firewall_device'],
      })
    ).toEqual({ delete_firewall_device: true });
  });
});

describe('getNodeBalancerPermittedEntityIdsFromLegacy', () => {
  it('returns only read_write NodeBalancers for restricted users', () => {
    expect(
      getNodeBalancerPermittedEntityIdsFromLegacy({
        entityType: 'nodebalancer',
        isRestricted: true,
        legacyPayload: grants(),
        permission: 'update_nodebalancer',
      })
    ).toEqual([1]);
  });

  it('returns every NodeBalancer for unrestricted users', () => {
    expect(
      getNodeBalancerPermittedEntityIdsFromLegacy({
        entityType: 'nodebalancer',
        isRestricted: false,
        legacyPayload: grants(),
        permission: 'update_nodebalancer',
      })
    ).toEqual([1, 2]);
  });
});
