import { useQuery } from '@tanstack/react-query';

import { FIREWALL_ACCOUNT_PERMISSIONS } from './catalog';
import { checkFirewallPermissions } from './checkFirewallPermissions';
import { toAPIErrors } from './toAPIErrors';
import { useFirewallPermissionMode } from './useFirewallPermissionMode';

import type {
  FirewallAccessType,
  FirewallAccountPermission,
  FirewallEntityPermission,
  FirewallLinodePermission,
  FirewallNodeBalancerPermission,
  FirewallPermission,
} from './catalog';
import type { APIError } from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

declare const PermissionByAccessKnown: {
  account: FirewallAccountPermission;
  firewall: FirewallEntityPermission;
  linode: FirewallLinodePermission;
  nodebalancer: FirewallNodeBalancerPermission;
};

type KnownAccessKeys = keyof typeof PermissionByAccessKnown &
  FirewallAccessType;

type AllowedPermissionsFor<A extends FirewallAccessType> =
  A extends KnownAccessKeys ? (typeof PermissionByAccessKnown)[A] : never;

const denyPermissions = <T extends readonly FirewallPermission[]>(
  permissionsToCheck: T
): Record<T[number], boolean> =>
  Object.fromEntries(
    permissionsToCheck.map((permission) => [permission, false])
  ) as Record<T[number], boolean>;

const pickPermissions = <T extends readonly FirewallPermission[]>(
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
 * Account checks always fetch the full Firewalls account catalog so every page
 * shares one React Query cache entry. Callers still pass the subset they need.
 */
const permissionsToFetch = (
  accessType: FirewallAccessType,
  permissionsToCheck: readonly FirewallPermission[]
): readonly FirewallPermission[] =>
  accessType === 'account' ? FIREWALL_ACCOUNT_PERMISSIONS : permissionsToCheck;

export type FirewallPermissionsResult<T extends readonly FirewallPermission[]> =
  {
    data: Record<T[number], boolean>;
  } & Omit<UseQueryResult<Record<T[number], boolean>, APIError[]>, 'data'>;

export function useFirewallPermissions<
  A extends 'account',
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: undefined,
  enabled?: boolean
): FirewallPermissionsResult<T>;

export function useFirewallPermissions<
  A extends Exclude<FirewallAccessType, 'account'>,
  T extends readonly AllowedPermissionsFor<A>[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId: number | string | undefined,
  enabled?: boolean
): FirewallPermissionsResult<T>;

/**
 * Returns the current user's Firewalls permissions for the given access type.
 *
 * `data` defaults to deny-all while the query is in flight. Include `isLoading`
 * before gating UI on permission values.
 */
export function useFirewallPermissions<
  A extends FirewallAccessType,
  T extends readonly FirewallPermission[],
>(
  accessType: A,
  permissionsToCheck: T,
  entityId?: number | string,
  enabled = true
): FirewallPermissionsResult<T> {
  const { data: mode, isLoading: isModeLoading } =
    useFirewallPermissionMode(enabled);

  const fetchPermissions = permissionsToFetch(accessType, permissionsToCheck);

  const query = useQuery({
    enabled: enabled && mode !== undefined,
    queryFn: () =>
      checkFirewallPermissions(accessType, fetchPermissions, entityId, {
        mode,
      }),
    queryKey: [
      'firewall-permissions',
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
  } as FirewallPermissionsResult<T>;
}
