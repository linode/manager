import { useAllLinodesQuery, useProfile } from '@linode/queries';
import { useQuery } from '@tanstack/react-query';

import { imagePermissions } from './client';
import { listImagePermittedEntityIds } from './listImagePermittedEntityIds';
import { toAPIErrors } from './toAPIErrors';
import { useImagePermissionMode } from './useImagePermissionMode';

import type { ImageLinodePermission } from './catalog';
import type { PermittedEntityIdsResult } from '@akamai/compute-ui-core/iam';
import type { APIError, Filter, Linode, Params } from '@linode/api-v4';

interface Props {
  enabled?: boolean;
  entityType: 'linode';
  filter?: Filter;
  params?: Params;
  permission: ImageLinodePermission;
}

interface PermittedEntitiesResult {
  data: Linode[] | undefined;
  entityCount: number | undefined;
  error: APIError[] | null;
  filter: Filter;
  isLoading: boolean;
}

/**
 * Lists the entities the user may act on for an Images permission.
 *
 * Unrestricted users receive the full entity list. Restricted users are
 * filtered to ids allowed for the requested permission.
 */
export const useImagePermittedEntities = ({
  enabled = true,
  entityType,
  filter = {},
  params = {},
  permission,
}: Props): PermittedEntitiesResult => {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { data: mode, isLoading: isModeLoading } =
    useImagePermissionMode(enabled);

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
        const entityIds = await listImagePermittedEntityIds(
          profile?.username ?? '',
          entityType,
          permission
        );

        return { entityIds, mode };
      }

      return imagePermissions.getPermittedEntityIds(entityType, permission, {
        mode,
      });
    },
    queryKey: ['image-permitted-entity-ids', entityType, permission, mode],
  });

  const linodeQuery = useAllLinodesQuery(params, filter, enabled);

  const data = !profileKnown
    ? undefined
    : isRestricted
      ? linodeQuery.data?.filter((linode) =>
          idsQuery.data?.entityIds.includes(linode.id)
        )
      : linodeQuery.data;

  return {
    data,
    entityCount: linodeQuery.data?.length,
    error: linodeQuery.error ?? toAPIErrors(idsQuery.error),
    filter,
    isLoading:
      isProfileLoading ||
      isModeLoading ||
      linodeQuery.isLoading ||
      (isRestricted && idsQuery.isLoading),
  };
};
