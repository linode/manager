import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  VPC_ACCOUNT_PERMISSIONS,
  VPC_ENTITY_PERMISSIONS,
  VPC_LINODE_PERMISSIONS,
} from './catalog';
import {
  getVPCPermittedEntityIdsFromLegacy,
  mapVPCPermissionsFromLegacy,
} from './legacy';

import type { VPCAccessType, VPCPermission } from './catalog';

/**
 * Permission client for the VPC UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const vpcPermissions = createPermissionClient<
  VPCAccessType,
  VPCPermission
>({
  legacy: {
    getPermittedEntityIds: getVPCPermittedEntityIdsFromLegacy,
    mapPermissions: mapVPCPermissionsFromLegacy,
  },
  permissions: {
    account: VPC_ACCOUNT_PERMISSIONS,
    linode: VPC_LINODE_PERMISSIONS,
    vpc: VPC_ENTITY_PERMISSIONS,
  },
});
