import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  IMAGE_ACCOUNT_PERMISSIONS,
  IMAGE_ENTITY_PERMISSIONS,
  IMAGE_LINODE_PERMISSIONS,
} from './catalog';
import {
  getImagePermittedEntityIdsFromLegacy,
  mapImagePermissionsFromLegacy,
} from './legacy';

import type { ImageAccessType, ImagePermission } from './catalog';

/**
 * Permission client for the Images UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const imagePermissions = createPermissionClient<
  ImageAccessType,
  ImagePermission
>({
  legacy: {
    getPermittedEntityIds: getImagePermittedEntityIdsFromLegacy,
    mapPermissions: mapImagePermissionsFromLegacy,
  },
  permissions: {
    account: IMAGE_ACCOUNT_PERMISSIONS,
    image: IMAGE_ENTITY_PERMISSIONS,
    linode: IMAGE_LINODE_PERMISSIONS,
  },
});
