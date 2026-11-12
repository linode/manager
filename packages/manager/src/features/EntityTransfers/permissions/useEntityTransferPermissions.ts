import { useQuery } from '@tanstack/react-query';

import { ENTITY_TRANSFER_ACCOUNT_PERMISSIONS } from './catalog';
import { checkEntityTransferPermissions } from './checkEntityTransferPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useEntityTransferPermissionMode } from './useEntityTransferPermissionMode';

import type {
  EntityTransferAccessType,
  EntityTransferPermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

const denyPermissions = <T extends readonly EntityTransferPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly EntityTransferPermission[]>(
  allowed: Record<string, boolean>,
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowed[permission] ?? false,
    ])
  ) as Record<T[number], boolean>;

export type EntityTransferPermissionsResult<
  T extends readonly EntityTransferPermission[],
> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

/**
 * Returns the current user's Entity Transfers permissions.
 *
 * Always fetches the full Entity Transfers catalog so every caller shares one
 * React Query cache entry. Callers still pass the subset they need.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useEntityTransferPermissions<
  T extends readonly EntityTransferPermission[],
>(
  accessType: EntityTransferAccessType,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled = true
): EntityTransferPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useEntityTransferPermissionMode(enabled);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkEntityTransferPermissions(
        accessType,
        ENTITY_TRANSFER_ACCOUNT_PERMISSIONS,
        entityId,
        { mode }
      ),
    queryKey: ['entity-transfer-permissions', accessType, entityId, mode],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as EntityTransferPermissionsResult<T>;
}
