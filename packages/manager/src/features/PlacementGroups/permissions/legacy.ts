import type {
  PlacementGroupAccessType,
  PlacementGroupPermission,
} from './catalog';
import type { LegacyPermissionsContext } from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface PlacementGroupLegacyGrants {
  global?: {
    add_linodes?: boolean | GrantLevel;
  };
}

const allowAll = (permissionsToCheck: readonly string[]) =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, true])
  );

/**
 * Grants → IAM mapping for the permissions the Placement Groups UI checks.
 *
 * Creating a Placement Group follows the account's Linode-create grant, so
 * `create_linode` maps to the legacy global `add_linodes` grant.
 */
export const mapPlacementGroupPermissionsFromLegacy = ({
  accessType,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<
  PlacementGroupAccessType,
  PlacementGroupPermission
>): Record<string, boolean> => {
  if (isRestricted === false) {
    return allowAll(permissionsToCheck);
  }

  const grants = legacyPayload as unknown as PlacementGroupLegacyGrants;

  if (accessType === 'account') {
    const canCreateLinode = Boolean(grants.global?.add_linodes);
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [
        permission,
        permission === 'create_linode' ? canCreateLinode : false,
      ])
    );
  }

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  );
};
