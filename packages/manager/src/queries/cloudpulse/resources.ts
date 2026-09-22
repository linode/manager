import { useQuery } from '@tanstack/react-query';

import { queryFactory } from './queries';

import type {
  APIError,
  Filter,
  FirewallDeviceEntity,
  Params,
} from '@linode/api-v4';
import type { CloudPulseResources } from 'src/features/CloudPulse/shared/CloudPulseResourcesSelect';
import type { AssociatedEntityType } from 'src/features/CloudPulse/shared/types';
import type { QueryFunctionType } from 'src/features/CloudPulse/Utils/models';

export const useResourcesQuery = (
  enabled = false,
  resourceType: string | undefined,
  params?: Params,
  filters?: Filter,
  associatedEntityType?: AssociatedEntityType,
  filterFn?: (resources: QueryFunctionType) => QueryFunctionType
) =>
  useQuery<any[], APIError[] | Error, CloudPulseResources[]>({
    ...queryFactory.resources(resourceType, params, filters),
    enabled,
    retry: resourceType === 'objectstorage' ? false : 3,
    select: (resources) => {
      if (!enabled) {
        return []; // Return empty array if the query is not enabled
      }
      const fileteredResources = filterFn?.(resources) ?? resources;
      return fileteredResources.map((resource) => {
        const entities: Record<string, string> = {};

        // handle separately for firewall resource type
        if (resourceType === 'firewall') {
          resource.entities?.forEach((entity: FirewallDeviceEntity) => {
            if (entity.type === associatedEntityType && entity.label) {
              entities[String(entity.id)] = entity.label;
            }
            if (
              associatedEntityType === 'linode' &&
              entity.type === 'linode_interface' &&
              entity.parent_entity?.label
            ) {
              entities[String(entity.parent_entity.id)] =
                entity.parent_entity.label;
            }
          });
        }
        const id =
          resourceType === 'objectstorage'
            ? resource.hostname || resource.id
            : String(resource.id);
        return {
          engineType: resource.engine,
          id,
          label: resourceType === 'objectstorage' ? id : resource.label,
          region: resource.region,
          regions: resource.regions ? resource.regions : [],
          tags: resource.tags,
          endpoint: resource.s3_endpoint,
          entities,
          clusterSize: resource.cluster_size,
          volumeLinodeId: String(resource.linode_id),
          volumeLinodeLabel: resource.linode_label,
          model_id: resource.allowed_models,
          model_name: resource.allowed_models,
        };
      });
    },
  });
