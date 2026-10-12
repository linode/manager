import { getProfile } from '@akamai/compute-ui-core/profile/api';

import { firewallPermissions } from './client';
import { EMPTY_LEGACY_GRANTS } from './emptyLegacyGrants';
import { mapFirewallPermissionsFromLegacy } from './legacy';

import type { FirewallAccessType, FirewallPermission } from './catalog';
import type {
  PermissionClientMethodOptions,
  PermissionMode,
} from '@akamai/compute-ui-core/iam';

export async function checkFirewallPermissions<
  T extends readonly FirewallPermission[],
>(
  accessType: FirewallAccessType,
  permissionsToCheck: T,
  entityId?: number | string,
  options?: PermissionClientMethodOptions
): Promise<{ allowed: Record<T[number], boolean>; mode: PermissionMode }> {
  const mode = options?.mode ?? (await firewallPermissions.getPermissionMode());

  // Unrestricted users have no grants document (API returns 204). Match the
  // legacy hook: derive permissions from profile.restricted only.
  if (mode === 'grants') {
    const profile = await getProfile();

    if (profile.restricted === false) {
      const allowed = mapFirewallPermissionsFromLegacy({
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

  const result = await firewallPermissions.checkPermissions(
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
