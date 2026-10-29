import { useQuery } from '@tanstack/react-query';

import { VPC_ACCOUNT_PERMISSIONS } from './catalog';
import { checkVPCPermissions } from './checkVPCPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useVPCPermissionMode } from './useVPCPermissionMode';

import type {
  VPCAccessType,
  VPCAccountPermission,
  VPCEntityPermission,
  VPCLinodePermission,
  VPCPermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: VPCAccountPermission;
  linode: VPCLinodePermission;
  vpc: VPCEntityPermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown & VPCAccessType;

type AllowedPermissionsFor<A extends VPCAccessType> = A extends KnownAccessKeys
  ? (typeof PermissionByAccessKnown)[A]
  : never;

const denyPermissions = <T extends readonly VPCPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly VPCPermission[]>(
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
 * Account checks always fetch the full VPC account catalog so every page
 * shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: VPCAccessType,
  permissionsToCheck: readonly VPCPermission[]
): readonly VPCPermission[] =>
  accessType === 'account' ? VPC_ACCOUNT_PERMISSIONS : permissionsToCheck;

export type VPCPermissionsResult<T extends readonly VPCPermission[]> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

export function useVPCPermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled?: boolean
): VPCPermissionsResult<T>;

export function useVPCPermissions<
  A extends Exclude<VPCAccessType, 'account'>,
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId: number | string | undefined,
  enabled?: boolean
): VPCPermissionsResult<T>;

/**
 * Returns the current user's VPC permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useVPCPermissions<
  A extends VPCAccessType,
  T extends readonly VPCPermission[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: number | string,
  enabled = true
): VPCPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useVPCPermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkVPCPermissions(accessType, fetchPermissions, entityId, {
        mode,
      }),
    queryKey: ['vpc-permissions', accessType, fetchPermissions, entityId, mode],
    select: (result) => pickPermissions(result.allowed, permissionsToCheck),
  });

  return {
    ...query,
    data: query.data ?? denyPermissions(permissionsToCheck),
    error: toAPIErrors(query.error),
    isLoading: isModeLoading || query.isLoading,
  } as VPCPermissionsResult<T>;
}
