import { useQuery } from '@tanstack/react-query';

import { BACKUPS_ACCOUNT_PERMISSIONS } from './catalog';
import { checkBackupsPermissions } from './checkBackupsPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useBackupsPermissionMode } from './useBackupsPermissionMode';

import type { BackupsAccessType, BackupsPermission } from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

const denyPermissions = <T extends readonly BackupsPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly BackupsPermission[]>(
  allowed: Record<string, boolean>,
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowed[permission] ?? false,
    ])
  ) as Record<T[number], boolean>;

export type BackupsPermissionsResult<T extends readonly BackupsPermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

/**
 * Returns the current user's Backups permissions.
 *
 * Always fetches the full Backups catalog so every caller shares one React Query
 * cache entry. Callers still pass the subset they need.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useBackupsPermissions<T extends readonly BackupsPermission[]>(
  accessType: BackupsAccessType,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled = true
): BackupsPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useBackupsPermissionMode(enabled);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkBackupsPermissions(
        accessType,
        BACKUPS_ACCOUNT_PERMISSIONS,
        entityId,
        { mode }
      ),
    queryKey: ['backups-permissions', accessType, entityId, mode],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as BackupsPermissionsResult<T>;
}
