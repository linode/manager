import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  VOLUME_ACCOUNT_PERMISSIONS,
  VOLUME_ENTITY_PERMISSIONS,
  VOLUME_LINODE_PERMISSIONS,
} from './catalog';
import {
  getVolumePermittedEntityIdsFromLegacy,
  mapVolumePermissionsFromLegacy,
} from './legacy';

import type { VolumeAccessType, VolumePermission } from './catalog';

/**
 * Permission client for the Volumes UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const volumePermissions = createPermissionClient<
  VolumeAccessType,
  VolumePermission
>({
  legacy: {
    getPermittedEntityIds: getVolumePermittedEntityIdsFromLegacy,
    mapPermissions: mapVolumePermissionsFromLegacy,
  },
  permissions: {
    account: VOLUME_ACCOUNT_PERMISSIONS,
    linode: VOLUME_LINODE_PERMISSIONS,
    volume: VOLUME_ENTITY_PERMISSIONS,
  },
});
