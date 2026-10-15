import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  FIREWALL_ACCOUNT_PERMISSIONS,
  FIREWALL_ENTITY_PERMISSIONS,
  FIREWALL_LINODE_PERMISSIONS,
  FIREWALL_NODEBALANCER_PERMISSIONS,
} from './catalog';
import {
  getFirewallPermittedEntityIdsFromLegacy,
  mapFirewallPermissionsFromLegacy,
} from './legacy';

import type { FirewallAccessType, FirewallPermission } from './catalog';

/**
 * Permission client for the Firewalls UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const firewallPermissions = createPermissionClient<
  FirewallAccessType,
  FirewallPermission
>({
  legacy: {
    getPermittedEntityIds: getFirewallPermittedEntityIdsFromLegacy,
    mapPermissions: mapFirewallPermissionsFromLegacy,
  },
  permissions: {
    account: FIREWALL_ACCOUNT_PERMISSIONS,
    firewall: FIREWALL_ENTITY_PERMISSIONS,
    linode: FIREWALL_LINODE_PERMISSIONS,
    nodebalancer: FIREWALL_NODEBALANCER_PERMISSIONS,
  },
});
