import { useQuery } from '@tanstack/react-query';

import { NODEBALANCER_ACCOUNT_PERMISSIONS } from './catalog';
import { checkNodeBalancerPermissions } from './checkNodeBalancerPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useNodeBalancerPermissionMode } from './useNodeBalancerPermissionMode';

import type {
  NodeBalancerAccessType,
  NodeBalancerAccountPermission,
  NodeBalancerEntityPermission,
  NodeBalancerFirewallPermission,
  NodeBalancerPermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: NodeBalancerAccountPermission;
  firewall: NodeBalancerFirewallPermission;
  nodebalancer: NodeBalancerEntityPermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown &
  NodeBalancerAccessType;

type AllowedPermissionsFor<A extends NodeBalancerAccessType> =
  A extends KnownAccessKeys ? (typeof PermissionByAccessKnown)[A] : never;

const denyPermissions = <T extends readonly NodeBalancerPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly NodeBalancerPermission[]>(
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
 * Account checks always fetch the full NodeBalancers account catalog so every
 * page shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: NodeBalancerAccessType,
  permissionsToCheck: readonly NodeBalancerPermission[]
): readonly NodeBalancerPermission[] =>
  accessType === 'account'
    ? NODEBALANCER_ACCOUNT_PERMISSIONS
    : permissionsToCheck;

export type NodeBalancerPermissionsResult<
  T extends readonly NodeBalancerPermission[],
> = {
  data: Record<T[number], boolean>;
} & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

export function useNodeBalancerPermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled?: boolean
): NodeBalancerPermissionsResult<T>;

export function useNodeBalancerPermissions<
  A extends Exclude<NodeBalancerAccessType, 'account'>,
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId: number | string | undefined,
  enabled?: boolean
): NodeBalancerPermissionsResult<T>;

/**
 * Returns the current user's NodeBalancers permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useNodeBalancerPermissions<
  A extends NodeBalancerAccessType,
  T extends readonly NodeBalancerPermission[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: number | string,
  enabled = true
): NodeBalancerPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useNodeBalancerPermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkNodeBalancerPermissions(accessType, fetchPermissions, entityId, {
        mode,
      }),
    queryKey: [
      'nodebalancer-permissions',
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
  } as NodeBalancerPermissionsResult<T>;
}
