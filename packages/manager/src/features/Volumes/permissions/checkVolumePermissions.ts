import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { volumePermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapVolumePermissionsFromLegacy } from './legacy';

import type { VolumeAccessType, VolumePermission } from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkVolumePermissions<
  T extends readonly VolumePermission[],
>(
  accessType: VolumeAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode = options?.mode ?? (await volumePermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Match the
  // legacy hook: derive permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (!profile.restricted) {
      const allowed = mapVolumePermissionsFromLegacy({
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

  const result = await volumePermissions.checkPermissions(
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
