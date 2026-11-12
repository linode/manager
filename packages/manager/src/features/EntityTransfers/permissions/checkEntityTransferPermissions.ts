import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { entityTransferPermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapEntityTransferPermissionsFromLegacy } from './legacy';

import type {
  EntityTransferAccessType,
  EntityTransferPermission,
} from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkEntityTransferPermissions<
  T extends readonly EntityTransferPermission[],
>(
  accessType: EntityTransferAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode =
    options?.mode ?? (await entityTransferPermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Derive
  // permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (profile.restricted === false) {
      const allowed = mapEntityTransferPermissionsFromLegacy({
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

  const result = await entityTransferPermissions.checkPermissions(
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
