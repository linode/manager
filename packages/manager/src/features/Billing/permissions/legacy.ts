import type { BillingAccessType, BillingPermission } from './catalog';
import type { LegacyPermissionsContext } from '@akamai/compute-ui-core/iam';

type GrantLevel = 'read_only' | 'read_write' | null;

interface BillingLegacyGrants {
  global?: {
    account_access?: GrantLevel;
  };
}

const READ_PERMISSIONS: readonly BillingPermission[] = [
  'list_billing_invoices',
  'list_billing_payments',
  'list_invoice_items',
];

/**
 * Grants → IAM mapping for the permissions the Billing UI checks.
 *
 * Invoice and payment lists need `account_access` of read_only or read_write.
 * Every other Billing permission needs read_write.
 */
export const mapBillingPermissionsFromLegacy = ({
  accessType,
  isRestricted,
  legacyPayload,
  permissionsToCheck,
}: LegacyPermissionsContext<BillingAccessType, BillingPermission>): Record<
  string,
  boolean
> => {
  const accountAccess = (legacyPayload as unknown as BillingLegacyGrants).global
    ?.account_access;
  const isAccount = accessType === 'account';
  const hasWriteAccess =
    isAccount && (isRestricted === false || accountAccess === 'read_write');
  const hasReadAccess =
    hasWriteAccess || (isAccount && accountAccess === 'read_only');

  return Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      READ_PERMISSIONS.includes(permission) ? hasReadAccess : hasWriteAccess,
    ])
  );
};
