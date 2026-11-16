import { useQuery } from '@tanstack/react-query';

import { VOLUME_ACCOUNT_PERMISSIONS } from './catalog';
import { checkVolumePermissions } from './checkVolumePermissions';
import { toAPIErrors } from './toAPIErrors';
import { useVolumePermissionMode } from './useVolumePermissionMode';

import type {
  VolumeAccessType,
  VolumeAccountPermission,
  VolumeEntityPermission,
  VolumeLinodePermission,
  VolumePermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: VolumeAccountPermission;
  linode: VolumeLinodePermission;
  volume: VolumeEntityPermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown & VolumeAccessType;

type AllowedPermissionsFor<A extends VolumeAccessType> =
  A extends KnownAccessKeys ? (typeof PermissionByAccessKnown)[A] : never;

const denyPermissions = <T extends readonly VolumePermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly VolumePermission[]>(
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
 * Account checks always fetch the full Volumes account catalog so every page
 * shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: VolumeAccessType,
  permissionsToCheck: readonly VolumePermission[]
): readonly VolumePermission[] =>
  accessType === 'account' ? VOLUME_ACCOUNT_PERMISSIONS : permissionsToCheck;

export type VolumePermissionsResult<T extends readonly VolumePermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

export function useVolumePermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled?: boolean
): VolumePermissionsResult<T>;

export function useVolumePermissions<
  A extends Exclude<VolumeAccessType, 'account'>,
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId: number | string | undefined,
  enabled?: boolean
): VolumePermissionsResult<T>;

/**
 * Returns the current user's Volumes permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useVolumePermissions<
  A extends VolumeAccessType,
  T extends readonly VolumePermission[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: number | string,
  enabled = true
): VolumePermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useVolumePermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkVolumePermissions(accessType, fetchPermissions, entityId, {
        mode,
      }),
    queryKey: [
      'volume-permissions',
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
  } as VolumePermissionsResult<T>;
}
