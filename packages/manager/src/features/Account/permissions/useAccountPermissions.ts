import { useQuery } from '@tanstack/react-query';

import { ACCOUNT_PERMISSIONS } from './catalog';
import { checkAccountPermissions } from './checkAccountPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useAccountPermissionMode } from './useAccountPermissionMode';

import type { AccountAccessType, AccountPermission } from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

const denyPermissions = <T extends readonly AccountPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly AccountPermission[]>(
  allowed: Record<string, boolean>,
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowed[permission] ?? false,
    ])
  ) as Record<T[number], boolean>;

export type AccountPermissionsResult<T extends readonly AccountPermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

/**
 * Returns the current user's Account permissions.
 *
 * Always fetches the full Account catalog so every page shares one React Query
 * cache entry. Callers still pass the subset they need.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useAccountPermissions<T extends readonly AccountPermission[]>(
  accessType: AccountAccessType,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled = true
): AccountPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useAccountPermissionMode(enabled);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkAccountPermissions(accessType, ACCOUNT_PERMISSIONS, entityId, {
        mode,
      }),
    queryKey: ['account-permissions', accessType, entityId, mode],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as AccountPermissionsResult<T>;
}
