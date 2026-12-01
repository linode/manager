import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { placementGroupPermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapPlacementGroupPermissionsFromLegacy } from './legacy';

import type {
  PlacementGroupAccessType,
  PlacementGroupPermission,
} from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkPlacementGroupPermissions<
  T extends readonly PlacementGroupPermission[],
>(
  accessType: PlacementGroupAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode =
    options?.mode ?? (await placementGroupPermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Match the
  // legacy hook: derive permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (profile.restricted === false) {
      const allowed = mapPlacementGroupPermissionsFromLegacy({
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

  const result = await placementGroupPermissions.checkPermissions(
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
