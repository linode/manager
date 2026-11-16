import {
  useAllLinodesQuery,
  useAllVolumesQuery,
  useProfile,
  volumePermittedEntityIdsQueryKey,
} from '@linode/queries';
import { useQuery } from '@tanstack/react-query';

import { volumePermissions } from './client';
import { listVolumePermittedEntityIds } from './listVolumePermittedEntityIds';
import { toAPIErrors } from './toAPIErrors';
import { useVolumePermissionMode } from './useVolumePermissionMode';

import type { VolumeEntityPermission, VolumeLinodePermission } from './catalog';
import type { PermittedEntityIdsResult } from '@akamai/compute-ui-core/iam';
import type { APIError, Filter, Linode, Params, Volume } from '@linode/api-v4';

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
  permission: VolumeLinodePermission;
}

interface VolumeProps extends SharedProps {
  entityType: 'volume';
  permission: VolumeEntityPermission;
}

export function useVolumePermittedEntities(
  props: LinodeProps
): PermittedEntitiesResult<Linode>;

export function useVolumePermittedEntities(
  props: VolumeProps
): PermittedEntitiesResult<Volume>;

/**
 * Lists Linodes a volume may be attached to, or volumes the user may attach.
 *
 * Unrestricted users receive the full entity list. Restricted users are
 * filtered to ids allowed for the requested permission.
 */
export function useVolumePermittedEntities({
  enabled = true,
  entityType,
  filter = {},
  params = {},
  permission,
}: LinodeProps | VolumeProps): PermittedEntitiesResult<Linode | Volume> {
  const { data: profile, isLoading: isProfileLoading } = useProfile();
  const { data: mode, isLoading: isModeLoading } =
    useVolumePermissionMode(enabled);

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
        const entityIds = await listVolumePermittedEntityIds(
          profile?.username ?? '',
          entityType,
          permission
        );

        return { entityIds, mode };
      }

      return volumePermissions.getPermittedEntityIds(entityType, permission, {
        mode,
      });
    },
    queryKey: [
      ...volumePermittedEntityIdsQueryKey,
      entityType,
      permission,
      mode,
    ],
  });

  const linodeQuery = useAllLinodesQuery(
    params,
    filter,
    enabled && entityType === 'linode'
  );
  const volumeQuery = useAllVolumesQuery(
    params,
    filter,
    enabled && entityType === 'volume'
  );

  const entityQuery = entityType === 'linode' ? linodeQuery : volumeQuery;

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
