import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import { ENTITY_TRANSFER_ACCOUNT_PERMISSIONS } from './catalog';
import { mapEntityTransferPermissionsFromLegacy } from './legacy';

import type {
  EntityTransferAccessType,
  EntityTransferPermission,
} from './catalog';

/**
 * Permission client for the Entity Transfers UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const entityTransferPermissions = createPermissionClient<
  EntityTransferAccessType,
  EntityTransferPermission
>({
  legacy: {
    mapPermissions: mapEntityTransferPermissionsFromLegacy,
  },
  permissions: {
    account: ENTITY_TRANSFER_ACCOUNT_PERMISSIONS,
  },
});
