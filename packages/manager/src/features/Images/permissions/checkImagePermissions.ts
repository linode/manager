import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { imagePermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapImagePermissionsFromLegacy } from './legacy';

import type { ImageAccessType, ImagePermission } from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkImagePermissions<
  T extends readonly ImagePermission[],
>(
  accessType: ImageAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode = options?.mode ?? (await imagePermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Derive
  // permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (profile.restricted === false) {
      const allowed = mapImagePermissionsFromLegacy({
        accessType,
        entityId,
        isRestricted: false,
        legacyPayload: EMPTY_LEGACY_GRANTS,
        permissionsToCheck,
      });

      return {
        allowed: allowed as Record<T[number], boolean>,
        mode: 'grants',
      };
    }
  }

  const result = await imagePermissions.checkPermissions(
    accessType,
    permissionsToCheck,
    entityId,
    { ...options, mode }
  );

  return {
    allowed: result.allowed as Record<T[number], boolean>,
    mode: result.mode,
  };
}
