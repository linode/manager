import { useQuery } from '@tanstack/react-query';

import { BILLING_ACCOUNT_PERMISSIONS } from './catalog';
import { checkBillingPermissions } from './checkBillingPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useBillingPermissionMode } from './useBillingPermissionMode';

import type { BillingAccessType, BillingPermission } from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

const denyPermissions = <T extends readonly BillingPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly BillingPermission[]>(
  allowed: Record<string, boolean>,
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowed[permission] ?? false,
    ])
  ) as Record<T[number], boolean>;

export type BillingPermissionsResult<T extends readonly BillingPermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

/**
 * Returns the current user's Billing permissions.
 *
 * Always fetches the full Billing catalog so every caller shares one React Query
 * cache entry. Callers still pass the subset they need.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useBillingPermissions<T extends readonly BillingPermission[]>(
  accessType: BillingAccessType,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled = true
): BillingPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useBillingPermissionMode(enabled);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkBillingPermissions(
        accessType,
        BILLING_ACCOUNT_PERMISSIONS,
        entityId,
        { mode }
      ),
    queryKey: ['billing-permissions', accessType, entityId, mode],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as BillingPermissionsResult<T>;
}
