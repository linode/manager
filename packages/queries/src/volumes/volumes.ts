import {
  attachVolume,
  cloneVolume,
  createVolume,
  deleteVolume,
  detachVolume,
  getLinodeVolumes,
  getVolume,
  getVolumes,
  migrateVolumes,
  resizeVolume,
  updateVolume,
} from '@linode/api-v4';
import { createQueryKeys } from '@lukemorales/query-key-factory';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { accountQueries } from '../account';
import { queryPresets } from '../base';
import { linodeQueries } from '../linodes';
import { profileQueries } from '../profile';
import { getAllVolumes, getAllVolumeTypes } from './requests';

import type { PriceType } from '@akamai/compute-ui-core/api';
import type {
  APIError,
  AttachVolumePayload,
  CloneVolumePayload,
  Filter,
  Params,
  ResizeVolumePayload,
  ResourcePage,
  UpdateVolumeRequest,
  Volume,
  VolumeRequestPayload,
} from '@linode/api-v4';

/**
 * Restricted-user entity ids for the Volumes UI.
 * Invalidate the `volume` segment after create or clone so the new volume is
 * included. Linode ids are unchanged by those mutations.
 */
export const volumePermittedEntityIdsQueryKey = [
  'volume-permitted-entity-ids',
] as const;

export const volumeQueries = createQueryKeys('volumes', {
  linode: (linodeId: number) => ({
    contextQueries: {
      volumes: (params: Params = {}, filter: Filter = {}) => ({
        queryFn: () => getLinodeVolumes(linodeId, params, filter),
        queryKey: [params, filter],
      }),
    },
    queryKey: [linodeId],
  }),
  lists: {
    contextQueries: {
      all: (params: Params = {}, filter: Filter = {}) => ({
        queryFn: () => getAllVolumes(params, filter),
        queryKey: [params, filter],
      }),
      infinite: (filter: Filter = {}) => ({
        queryFn: ({ pageParam }) =>
          getVolumes({ page: pageParam as number, page_size: 25 }, filter),
        queryKey: [filter],
      }),
      paginated: (params: Params = {}, filter: Filter = {}) => ({
        queryFn: () => getVolumes(params, filter),
        queryKey: [params, filter],
      }),
    },
    queryKey: null,
  },
  types: {
    queryFn: getAllVolumeTypes,
    queryKey: null,
  },
  volume: (id: number) => ({
    queryFn: () => getVolume(id),
    queryKey: [id],
  }),
});

export const useVolumeQuery = (id: number, enabled = true) => {
  return useQuery<Volume, APIError[]>({
    ...volumeQueries.volume(id),
    enabled,
  });
};

export const useVolumesQuery = (params: Params, filter: Filter) =>
  useQuery<ResourcePage<Volume>, APIError[]>({
    ...volumeQueries.lists._ctx.paginated(params, filter),
    placeholderData: keepPreviousData,
  });

export const useVolumeTypesQuery = () =>
  useQuery<PriceType[], APIError[]>({
    ...volumeQueries.types,
    ...queryPresets.oneTimeFetch,
  });

export const useInfiniteVolumesQuery = (filter: Filter, enabled?: boolean) =>
  useInfiniteQuery<ResourcePage<Volume>, APIError[]>({
    ...volumeQueries.lists._ctx.infinite(filter),
    enabled,
    getNextPageParam: ({ page, pages }) => {
      if (page === pages) {
        return undefined;
      }
      return page + 1;
    },
    initialPageParam: 1,
    retry: false,
  });

export const useAllVolumesQuery = (
  params: Params = {},
  filter: Filter = {},
  enabled = true,
) =>
  useQuery<Volume[], APIError[]>({
    ...volumeQueries.lists._ctx.all(params, filter),
    enabled,
  });

export const useLinodeVolumesQuery = (
  linodeId: number,
  params: Params = {},
  filter: Filter = {},
  enabled = true,
) =>
  useQuery<ResourcePage<Volume>, APIError[]>({
    ...volumeQueries.linode(linodeId)._ctx.volumes(params, filter),
    enabled,
    placeholderData: keepPreviousData,
  });

interface ResizeVolumePayloadWithId extends ResizeVolumePayload {
  volumeId: number;
}

export const useResizeVolumeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<Volume, APIError[], ResizeVolumePayloadWithId>({
    mutationFn: ({ volumeId, ...data }) => resizeVolume(volumeId, data),
    onSuccess(volume) {
      // Update the specific volume
      queryClient.setQueryData<Volume>(
        volumeQueries.volume(volume.id).queryKey,
        volume,
      );
      // Invalidate all lists
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });
      // If the volume is assigned to a Linode, invalidate that Linode's list
      if (volume.linode_id) {
        queryClient.invalidateQueries({
          queryKey: volumeQueries.linode(volume.linode_id)._ctx.volumes._def,
        });
      }
    },
  });
};

interface CloneVolumePayloadWithId extends CloneVolumePayload {
  volumeId: number;
}

export const useCloneVolumeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<Volume, APIError[], CloneVolumePayloadWithId>({
    mutationFn: ({ volumeId, ...data }) => cloneVolume(volumeId, data),
    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });
      // A clone is a new volume. Restricted users receive a grant on it, so
      // the cached attachable volume ids must be refreshed.
      queryClient.invalidateQueries({
        queryKey: [...volumePermittedEntityIdsQueryKey, 'volume'],
      });
      queryClient.invalidateQueries({
        queryKey: profileQueries.grants.queryKey,
      });
    },
  });
};

export const useDeleteVolumeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<{}, APIError[], { id: number }>({
    mutationFn: ({ id }) => deleteVolume(id),
    onSuccess() {
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });
    },
  });
};

export const useCreateVolumeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<Volume, APIError[], VolumeRequestPayload>({
    mutationFn: createVolume,
    onSuccess(volume) {
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });
      if (volume.linode_id) {
        queryClient.invalidateQueries({
          queryKey: volumeQueries.linode(volume.linode_id)._ctx.volumes._def,
        });
        // Invalidate the Linode's configs because the volume will now be returned as a Config device
        queryClient.invalidateQueries({
          queryKey: linodeQueries.linode(volume.linode_id)._ctx.configs
            .queryKey,
        });
      }
      // If a restricted user creates an entity, we must make sure grants are up to date.
      queryClient.invalidateQueries({
        queryKey: profileQueries.grants.queryKey,
      });
      queryClient.invalidateQueries({
        queryKey: [...volumePermittedEntityIdsQueryKey, 'volume'],
      });
    },
  });
};

export const useVolumesMigrateMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<{}, APIError[], number[]>({
    mutationFn: migrateVolumes,
    onSuccess: () => {
      // If a customer "force" migrates they will then see a
      // `volume_migration_imminent` notification instead of
      // the `volume_migration_scheduled` notification.
      setTimeout(() => {
        // Refetch notifications after 1.5 seconds. The API needs some time to process.
        queryClient.invalidateQueries({
          queryKey: accountQueries.notifications.queryKey,
        });
      }, 1500);
    },
  });
};

export const useVolumeUpdateMutation = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation<Volume, APIError[], UpdateVolumeRequest>({
    mutationFn: (data) => updateVolume(id, data),
    onSuccess(volume) {
      // Update the specific volume
      queryClient.setQueryData<Volume>(
        volumeQueries.volume(volume.id).queryKey,
        volume,
      );
      // Invalidate all lists
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });
      // If the volume is assigned to a Linode, invalidate that Linodes's list
      if (volume.linode_id) {
        queryClient.invalidateQueries({
          queryKey: volumeQueries.linode(volume.linode_id)._ctx.volumes._def,
        });
      }
    },
  });
};

interface AttachVolumePayloadWithId extends AttachVolumePayload {
  volumeId: number;
}

export const useAttachVolumeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation<Volume, APIError[], AttachVolumePayloadWithId>({
    mutationFn: ({ volumeId, ...data }) => attachVolume(volumeId, data),
    onSuccess(volume) {
      // Update the specific volume
      queryClient.setQueryData<Volume>(
        volumeQueries.volume(volume.id).queryKey,
        volume,
      );
      // Invalidate all lists
      queryClient.invalidateQueries({
        queryKey: volumeQueries.lists.queryKey,
      });

      // If the volume is assigned to a Linode, invalidate that Linode's list
      if (volume.linode_id) {
        queryClient.invalidateQueries({
          queryKey: volumeQueries.linode(volume.linode_id)._ctx.volumes._def,
        });
      }
    },
  });
};

export const useDetachVolumeMutation = () => {
  return useMutation<{}, APIError[], { id: number }>({
    mutationFn: ({ id }) => detachVolume(id),
  });
};
