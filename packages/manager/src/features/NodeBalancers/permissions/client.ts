import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  NODEBALANCER_ACCOUNT_PERMISSIONS,
  NODEBALANCER_ENTITY_PERMISSIONS,
  NODEBALANCER_FIREWALL_PERMISSIONS,
} from './catalog';
import {
  getNodeBalancerPermittedEntityIdsFromLegacy,
  mapNodeBalancerPermissionsFromLegacy,
} from './legacy';

import type { NodeBalancerAccessType, NodeBalancerPermission } from './catalog';

/**
 * Permission client for the NodeBalancers UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const nodeBalancerPermissions = createPermissionClient<
  NodeBalancerAccessType,
  NodeBalancerPermission
>({
  legacy: {
    getPermittedEntityIds: getNodeBalancerPermittedEntityIdsFromLegacy,
    mapPermissions: mapNodeBalancerPermissionsFromLegacy,
  },
  permissions: {
    account: NODEBALANCER_ACCOUNT_PERMISSIONS,
    firewall: NODEBALANCER_FIREWALL_PERMISSIONS,
    nodebalancer: NODEBALANCER_ENTITY_PERMISSIONS,
  },
});
