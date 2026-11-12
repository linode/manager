import type {
  EntityTransferAccessType,
  EntityTransferPermission,
} from './catalog';
import type { LegacyPermissionsContext } from '@akamai/compute-ui-core/iam';

/**
 * Grants → IAM mapping for the permissions the Entity Transfers UI checks.
 *
 * Service transfers have no grant equivalent, so only unrestricted users get them.
 */
export const mapEntityTransferPermissionsFromLegacy = ({
  accessType,
  isRestricted,
  permissionsToCheck,
}: LegacyPermissionsContext<
  EntityTransferAccessType,
  EntityTransferPermission
>): Record<string, boolean> => {
  const allowed = accessType === 'account' && isRestricted === false;

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, allowed])
  );
};
