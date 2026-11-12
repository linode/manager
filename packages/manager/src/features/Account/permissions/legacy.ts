import type { AccountAccessType, AccountPermission } from './catalog';
import type { LegacyPermissionsContext } from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface AccountLegacyGrants {
  global?: {
    account_access?: GrantLevel;
    cancel_account?: boolean | GrantLevel;
  };
}

/**
 * Grants → IAM mapping for the permissions the Account UI checks.
 *
 * `account_access` drives read/write. `list_account_logins` has no grant
 * equivalent, so only unrestricted users get it.
 */
export const mapAccountPermissionsFromLegacy = ({
  accessType,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<AccountAccessType, AccountPermission>): Record<
  string,
  boolean
> => {
  const unrestricted = isRestricted === false;

  if (accessType !== 'account') {
    return Object.fromEntries(
      permissionsToCheck.map((permission) => [permission, false])
    );
  }

  const global = (legacyPayload as unknown as AccountLegacyGrants).global;
  const hasWriteAccess =
    unrestricted || global?.account_access === 'read_write';
  const hasReadAccess =
    hasWriteAccess || global?.account_access === 'read_only';

  const allowedByPermission: Record<AccountPermission, boolean> = {
    cancel_account: hasWriteAccess || Boolean(global?.cancel_account),
    enable_managed: hasWriteAccess,
    list_account_logins: unrestricted,
    list_volume_quotas: hasReadAccess,
    make_billing_payment: hasWriteAccess,
    update_account_settings: hasWriteAccess,
    view_account_settings: hasReadAccess,
    view_volume_quota_usage: hasReadAccess,
  };

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowedByPermission[permission] ?? false,
    ])
  );
};
