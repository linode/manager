import { useAllLinodesQuery, useProfile } from '@linode/queries';
import { useQuery } from '@tanstack/react-query';

import { vpcPermissions } from './client';
import { listVPCPermittedEntityIds } from './listVPCPermittedEntityIds';
import { toAPIErrors } from './toAPIErrors';
import { useVPCPermissionMode } from './useVPCPermissionMode';

import type { VPCLinodeListPermission } from './catalog';
import type { PermittedEntityIdsResult } from '@akamai/compute-ui-core/iam';
import type { APIError, Filter, Linode, Params } from '@linode/api-v4';
import type { QueryObserverResult } from '@tanstack/react-query';

interface PermittedEntitiesResult {
  data: Linode[] | undefined;
  error: APIError[] | null;
  filter: Filter;
  isLoading: boolean;
  refetch: () => Promise<QueryObserverResult<Linode[], APIError[]>>;
}

interface Props {
  enabled?: boolean;
  filter?: Filter;
  params?: Params;
  permission: VPCLinodeListPermission;
}

/**
 * Lists Linodes the user may assign to a subnet, or unassign from one.
 *
 * Unrestricted users receive the full Linode list. Restricted users are
 * filtered to ids allowed for the requested permission.
 */
export function useVPCPermittedEntities({
  enabled = true,
  filter = {},
  params = {},
  permission,
}: Props): PermittedEntitiesResult {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { data: mode, isLoading: isModeLoading } =
    useVPCPermissionMode(enabled);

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
        const entityIds = await listVPCPermittedEntityIds(
          profile?.username ?? '',
          'linode',
          permission
        );

        return { entityIds, mode };
      }

      return vpcPermissions.getPermittedEntityIds('linode', permission, {
        mode,
      });
    },
    queryKey: ['vpc-permitted-entity-ids', 'linode', permission, mode],
  });

  const entityQuery = useAllLinodesQuery(params, filter, enabled);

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
    refetch: entityQuery.refetch,
  };
}
