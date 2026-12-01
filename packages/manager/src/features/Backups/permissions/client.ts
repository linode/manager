import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import { BACKUPS_ACCOUNT_PERMISSIONS } from './catalog';
import { mapBackupsPermissionsFromLegacy } from './legacy';

import type { BackupsAccessType, BackupsPermission } from './catalog';

/**
 * Permission client for the Backups UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const backupsPermissions = createPermissionClient<
  BackupsAccessType,
  BackupsPermission
>({
  legacy: {
    mapPermissions: mapBackupsPermissionsFromLegacy,
  },
  permissions: {
    account: BACKUPS_ACCOUNT_PERMISSIONS,
  },
});
