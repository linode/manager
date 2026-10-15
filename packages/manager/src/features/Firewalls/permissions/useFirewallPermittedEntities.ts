import {
  useAllLinodesQuery,
  useAllNodeBalancersQuery,
  useProfile,
} from '@linode/queries';
import { useQuery } from '@tanstack/react-query';

import { firewallPermissions } from './client';
import { listFirewallPermittedEntityIds } from './listFirewallPermittedEntityIds';
import { toAPIErrors } from './toAPIErrors';
import { useFirewallPermissionMode } from './useFirewallPermissionMode';

import type {
  FirewallLinodePermission,
  FirewallNodeBalancerPermission,
} from './catalog';
import type { PermittedEntityIdsResult } from '@akamai/compute-ui-core/iam';
import type {
  APIError,
  Filter,
  Linode,
  NodeBalancer,
  Params,
} from '@linode/api-v4';

interface PermittedEntitiesResult<T> {
  data: T[] | undefined;
  error: APIError[] | null;
  filter: Filter;
  isLoading: boolean;
}

interface SharedProps {
  enabled?: boolean;
  filter?: Filter;
  params?: Params;
}

interface LinodeProps extends SharedProps {
  entityType: 'linode';
  permission: FirewallLinodePermission;
}

interface NodeBalancerProps extends SharedProps {
  entityType: 'nodebalancer';
  permission: FirewallNodeBalancerPermission;
}

export function useFirewallPermittedEntities(
  props: LinodeProps
): PermittedEntitiesResult<Linode>;

export function useFirewallPermittedEntities(
  props: NodeBalancerProps
): PermittedEntitiesResult<NodeBalancer>;

/**
 * Lists Linodes or NodeBalancers the user may attach to a firewall.
 *
 * Unrestricted users receive the full entity list. Restricted users are
 * filtered to ids allowed for the requested permission.
 */
export function useFirewallPermittedEntities({
  enabled = true,
  entityType,
  filter = {},
  params = {},
  permission,
}: LinodeProps | NodeBalancerProps): PermittedEntitiesResult<
  Linode | NodeBalancer
> {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { data: mode, isLoading: isModeLoading } =
    useFirewallPermissionMode(enabled);

  const isRestricted = profile?.restricted === true;
  const profileKnown = profile !== undefined;

  const idsQuery = useQuery<PermittedEntityIdsResult>({
    enabled:
      enabled &&
      profileKnown &&
      isRestricted &&
      mode !== undefined &&
      Boolean(profile?.username),
    queryFn: async () => {
      if (mode === 'iam') {
        const entityIds = await listFirewallPermittedEntityIds(
          profile?.username ?? '',
          entityType,
          permission
        );

        return { entityIds, mode };
      }

      return firewallPermissions.getPermittedEntityIds(entityType, permission, {
        mode,
      });
    },
    queryKey: ['firewall-permitted-entity-ids', entityType, permission, mode],
  });

  const linodeQuery = useAllLinodesQuery(
    params,
    filter,
    enabled && entityType === 'linode'
  );
  const nodeBalancerQuery = useAllNodeBalancersQuery(
    enabled && entityType === 'nodebalancer',
    params,
    filter
  );

  const entityQuery = entityType === 'linode' ? linodeQuery : nodeBalancerQuery;

  const data = !profileKnown
    ? undefined
    : isRestricted
      ? entityQuery.data?.filter((entity) =>
          idsQuery.data?.entityIds.includes(entity.id)
        )
      : entityQuery.data;

  return {
    data,
    error: entityQuery.error ?? toAPIErrors(idsQuery.error),
    filter,
    isLoading:
      isProfileLoading ||
      isModeLoading ||
      entityQuery.isLoading ||
      (isRestricted && idsQuery.isLoading),
  };
}
