import type { BackupsAccessType, BackupsPermission } from './catalog';
import type { LegacyPermissionsContext } from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface BackupsLegacyGrants {
  global?: {
    account_access?: GrantLevel;
  };
}

/**
 * Grants → IAM mapping for the permissions the Backups UI checks.
 *
 * `update_account_settings` requires `account_access: read_write`.
 */
export const mapBackupsPermissionsFromLegacy = ({
  accessType,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<BackupsAccessType, BackupsPermission>): Record<
  string,
  boolean
> => {
  const global = (legacyPayload as unknown as BackupsLegacyGrants).global;
  const canUpdateAccountSettings =
    accessType === 'account' &&
    (isRestricted === false || global?.account_access === 'read_write');

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      permission === 'update_account_settings' && canUpdateAccountSettings,
    ])
  );
};
