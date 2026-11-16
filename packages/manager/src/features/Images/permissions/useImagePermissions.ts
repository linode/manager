import { useQuery } from '@tanstack/react-query';

import { IMAGE_ACCOUNT_PERMISSIONS } from './catalog';
import { checkImagePermissions } from './checkImagePermissions';
import { toAPIErrors } from './toAPIErrors';
import { useImagePermissionMode } from './useImagePermissionMode';

import type {
  ImageAccessType,
  ImageAccountPermission,
  ImageEntityPermission,
  ImageLinodePermission,
  ImagePermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: ImageAccountPermission;
  image: ImageEntityPermission;
  linode: ImageLinodePermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown & ImageAccessType;

type AllowedPermissionsFor<A extends ImageAccessType> =
  A extends KnownAccessKeys ? (typeof PermissionByAccessKnown)[A] : never;

const denyPermissions = <T extends readonly ImagePermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly ImagePermission[]>(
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
 * Account checks always fetch the full Images account catalog so every page
 * shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: ImageAccessType,
  permissionsToCheck: readonly ImagePermission[]
): readonly ImagePermission[] =>
  accessType === 'account' ? IMAGE_ACCOUNT_PERMISSIONS : permissionsToCheck;

export type ImagePermissionsResult<T extends readonly ImagePermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

export function useImagePermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled?: boolean
): ImagePermissionsResult<T>;

export function useImagePermissions<
  A extends Exclude<ImageAccessType, 'account'>,
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId: number | string | undefined,
  enabled?: boolean
): ImagePermissionsResult<T>;

/**
 * Returns the current user's Images permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useImagePermissions<
  A extends ImageAccessType,
  T extends readonly ImagePermission[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: number | string,
  enabled = true
): ImagePermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useImagePermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkImagePermissions(accessType, fetchPermissions, entityId, { mode }),
    queryKey: [
      'image-permissions',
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
  } as ImagePermissionsResult<T>;
}
