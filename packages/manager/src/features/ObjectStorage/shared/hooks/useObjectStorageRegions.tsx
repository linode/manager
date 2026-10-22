import { useRegionsQuery } from '@linode/queries';
import * as React from 'react';

import { useFlags } from 'src/hooks/useFlags';
import { useObjectStorageRegionsQuery } from 'src/queries/object-storage/queries';

import type {
  APIError,
  ObjectStorageKeyClass,
  ObjectStorageRegion,
  Region,
} from '@linode/api-v4';

export interface UseObjectStorageRegionsOptions {
  enabled?: boolean;
  supportedKeyClass?: null | ObjectStorageKeyClass;
}

export interface UseObjectStorageRegionsResult {
  errors: APIError[] | null;
  isError: boolean;
  isLoading: boolean;
  isPending: boolean;
  // TODO: Once we enable Object Storage regions endpoint permanently,
  //  we can return a list of ObjectStorageRegion instead of Region
  //  and apply conversion to Region only when needed.
  objectStorageRegions: Region[] | undefined;
}

/**
 * A hook that returns a list of regions that support Object Storage.
 */
export function useObjectStorageRegions({
  enabled = true,
  supportedKeyClass = null,
}: UseObjectStorageRegionsOptions = {}): UseObjectStorageRegionsResult {
  const { objectStorageRegionsApiEndpoint } = useFlags();

  const {
    data: allRegions,
    error: regionsErrors,
    isError: isRegionsError,
    isLoading: isRegionsLoading,
    isPending: isRegionsPending,
  } = useRegionsQuery(enabled && objectStorageRegionsApiEndpoint === false);

  const {
    data: rawObjectStorageRegions,
    error: objectStorageRegionsErrors,
    isError: isObjectStorageRegionsError,
    isLoading: isObjectStorageRegionsLoading,
    isPending: isObjectStorageRegionsPending,
  } = useObjectStorageRegionsQuery(
    enabled && objectStorageRegionsApiEndpoint === true
  );

  const isFeatureFlagPending = objectStorageRegionsApiEndpoint === undefined;

  const objectStorageRegions = React.useMemo(() => {
    if (objectStorageRegionsApiEndpoint) {
      let regions = rawObjectStorageRegions;
      if (supportedKeyClass) {
        regions = regions?.filter((region) =>
          region.supported_key_classes?.includes(supportedKeyClass)
        );
      }
      return regions?.map((region) =>
        convertObjectStorageRegionToRegion(region)
      );
    }

    // For v4/regions endpoint, only 'E' key class is supported
    if (supportedKeyClass && supportedKeyClass !== 'E') {
      return [];
    }

    return allRegions?.filter((region) =>
      region.capabilities.includes('Object Storage')
    );
  }, [
    allRegions,
    rawObjectStorageRegions,
    objectStorageRegionsApiEndpoint,
    supportedKeyClass,
  ]);

  return {
    errors: regionsErrors || objectStorageRegionsErrors,
    objectStorageRegions,
    isLoading:
      (enabled && isFeatureFlagPending) ||
      isRegionsLoading ||
      isObjectStorageRegionsLoading,
    isError: isRegionsError || isObjectStorageRegionsError,
    isPending:
      isFeatureFlagPending ||
      (objectStorageRegionsApiEndpoint
        ? isObjectStorageRegionsPending
        : isRegionsPending),
  };
}

function convertObjectStorageRegionToRegion(
  objectStorageRegion: ObjectStorageRegion
): Region {
  return {
    id: objectStorageRegion.id,
    country: objectStorageRegion.country,
    capabilities: ['Object Storage'],
    label: objectStorageRegion.label,
    status: 'ok',
    site_type: 'core',
    monitors: {
      metrics: [],
      alerts: [],
    },
    placement_group_limits: {
      maximum_linodes_per_flexible_pg: null,
      maximum_linodes_per_pg: null,
      maximum_pgs_per_customer: null,
    },
    resolvers: {
      ipv4: '',
      ipv6: '',
    },
  };
}
