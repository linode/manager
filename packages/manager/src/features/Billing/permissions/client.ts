import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import { BILLING_ACCOUNT_PERMISSIONS } from './catalog';
import { mapBillingPermissionsFromLegacy } from './legacy';

import type { BillingAccessType, BillingPermission } from './catalog';

/**
 * Permission client for the Billing UI.
 *
 * Mode follows the Compute UI probe: IAM when the account responds, grants otherwise.
 */
export const billingPermissions = createPermissionClient<
  BillingAccessType,
  BillingPermission
>({
  legacy: {
    mapPermissions: mapBillingPermissionsFromLegacy,
  },
  permissions: {
    account: BILLING_ACCOUNT_PERMISSIONS,
  },
});
