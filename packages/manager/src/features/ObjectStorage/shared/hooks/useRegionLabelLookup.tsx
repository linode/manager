import React from 'react';

import { useObjectStorageRegions } from 'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions';

import type { APIError } from '@linode/api-v4';

interface UseRegionLabelLookupResult {
  errors: APIError[] | null;
  isError: boolean;
  isLoading: boolean;
  regionLabelLookup: RegionLabelLookup;
}

export interface RegionLabelLookup {
  get: (regionId: string) => string;
}

export function useRegionLabelLookup(): UseRegionLabelLookupResult {
  const { objectStorageRegions, errors, isError, isLoading } =
    useObjectStorageRegions();

  const regionLabelLookup = React.useMemo<RegionLabelLookup>(() => {
    const result =
      objectStorageRegions?.reduce<Record<string, string>>((acc, region) => {
        acc[region.id] = region.label;
        return acc;
      }, {}) ?? {};

    return {
      get: (regionId) => result[regionId] ?? regionId,
    };
  }, [objectStorageRegions]);

  return {
    regionLabelLookup,
    errors,
    isError,
    isLoading,
  };
}
