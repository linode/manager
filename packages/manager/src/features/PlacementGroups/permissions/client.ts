import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import { PLACEMENT_GROUP_ACCOUNT_PERMISSIONS } from './catalog';
import { mapPlacementGroupPermissionsFromLegacy } from './legacy';

import type {
  PlacementGroupAccessType,
  PlacementGroupPermission,
} from './catalog';

/**
 * Permission client for the Placement Groups UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const placementGroupPermissions = createPermissionClient<
  PlacementGroupAccessType,
  PlacementGroupPermission
>({
  legacy: {
    mapPermissions: mapPlacementGroupPermissionsFromLegacy,
  },
  permissions: {
    account: PLACEMENT_GROUP_ACCOUNT_PERMISSIONS,
  },
});
