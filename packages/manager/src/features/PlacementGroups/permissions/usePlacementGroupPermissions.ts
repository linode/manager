import { useQuery } from '@tanstack/react-query';

import { PLACEMENT_GROUP_ACCOUNT_PERMISSIONS } from './catalog';
import { checkPlacementGroupPermissions } from './checkPlacementGroupPermissions';
import { toAPIErrors } from './toAPIErrors';
import { usePlacementGroupPermissionMode } from './usePlacementGroupPermissionMode';

import type {
  PlacementGroupAccessType,
  PlacementGroupPermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: PlacementGroupPermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown &
  PlacementGroupAccessType;

type AllowedPermissionsFor<A extends PlacementGroupAccessType> =
  A extends KnownAccessKeys ? (typeof PermissionByAccessKnown)[A] : never;

const denyPermissions = <T extends readonly PlacementGroupPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly PlacementGroupPermission[]>(
  allowed: Record<string, boolean>,
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [
      permission,
      allowed[permission] ?? false,
    ])
  ) as Record<T[number], boolean>;

/**
 * Account checks always fetch the full Placement Groups account catalog so every
 * page shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: PlacementGroupAccessType,
  permissionsToCheck: readonly PlacementGroupPermission[]
): readonly PlacementGroupPermission[] =>
  accessType === 'account'
    ? PLACEMENT_GROUP_ACCOUNT_PERMISSIONS
    : permissionsToCheck;

export type PlacementGroupPermissionsResult<
  T extends readonly PlacementGroupPermission[],
> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

/**
 * Returns the current user's Placement Groups permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function usePlacementGroupPermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled = true
): PlacementGroupPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    usePlacementGroupPermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkPlacementGroupPermissions(accessType, fetchPermissions, entityId, {
        mode,
      }),
    queryKey: [
      'placement-group-permissions',
      accessType,
      fetchPermissions,
      entityId,
      mode,
    ],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as PlacementGroupPermissionsResult<T>;
}
