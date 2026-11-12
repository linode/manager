import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import { ACCOUNT_PERMISSIONS } from './catalog';
import { mapAccountPermissionsFromLegacy } from './legacy';

import type { AccountAccessType, AccountPermission } from './catalog';

/**
 * Permission client for the Account UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const accountPermissions = createPermissionClient<
  AccountAccessType,
  AccountPermission
>({
  legacy: {
    mapPermissions: mapAccountPermissionsFromLegacy,
  },
  permissions: {
    account: ACCOUNT_PERMISSIONS,
  },
});
