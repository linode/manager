import { useAllNodeBalancersQuery, useProfile } from '@linode/queries';
import { useQuery } from '@tanstack/react-query';

import { nodeBalancerPermissions } from './client';
import { listNodeBalancerPermittedEntityIds } from './listNodeBalancerPermittedEntityIds';
import { toAPIErrors } from './toAPIErrors';
import { useNodeBalancerPermissionMode } from './useNodeBalancerPermissionMode';

import type { NodeBalancerEntityPermission } from './catalog';
import type { PermittedEntityIdsResult } from '@akamai/compute-ui-core/iam';
import type { APIError, Filter, NodeBalancer, Params } from '@linode/api-v4';

interface Props {
  enabled?: boolean;
  entityType: 'nodebalancer';
  filter?: Filter;
  params?: Params;
  permission: NodeBalancerEntityPermission;
}

interface PermittedEntitiesResult {
  data: NodeBalancer[] | undefined;
  error: APIError[] | null;
  filter: Filter;
  isLoading: boolean;
}

/**
 * Lists NodeBalancers the user may act on for the given permission.
 *
 * Unrestricted users receive the full list. Restricted users are filtered to
 * ids allowed for the requested permission.
 */
export const useNodeBalancerPermittedEntities = ({
  enabled = true,
  entityType,
  filter = {},
  params = {},
  permission,
}: Props): PermittedEntitiesResult => {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { data: mode, isLoading: isModeLoading } =
    useNodeBalancerPermissionMode(enabled);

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
        const entityIds = await listNodeBalancerPermittedEntityIds(
          profile?.username ?? '',
          entityType,
          permission
        );

        return { entityIds, mode };
      }

      return nodeBalancerPermissions.getPermittedEntityIds(
        entityType,
        permission,
        { mode }
      );
    },
    queryKey: [
      'nodebalancer-permitted-entity-ids',
      entityType,
      permission,
      mode,
    ],
  });

  const entityQuery = useAllNodeBalancersQuery(enabled, params, filter);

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
};
