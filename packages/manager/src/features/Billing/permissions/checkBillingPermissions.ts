import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { billingPermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapBillingPermissionsFromLegacy } from './legacy';

import type { BillingAccessType, BillingPermission } from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkBillingPermissions<
  T extends readonly BillingPermission[],
>(
  accessType: BillingAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode = options?.mode ?? (await billingPermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Derive
  // permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (profile.restricted === false) {
      const allowed = mapBillingPermissionsFromLegacy({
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

  const result = await billingPermissions.checkPermissions(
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
