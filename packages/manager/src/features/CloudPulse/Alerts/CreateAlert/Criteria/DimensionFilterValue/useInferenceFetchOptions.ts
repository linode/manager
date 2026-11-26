import { useInferenceModelsQuery } from '@linode/queries';
import { useMemo } from 'react';

import { useResourcesQuery } from 'src/queries/cloudpulse/resources';

import { getFilterFn } from '../../../Utils/utils';
import { scopeBasedFilteredResources } from './utils';

import type { FetchOptions, FetchOptionsProps } from './constants';

/**
 * Fetch selectable options for the inference model_id dimension.
 * Models are derived from the allowed_models of the selected API keys (entities).
 */
export function useInferenceFetchOptions(
  props: FetchOptionsProps
): FetchOptions {
  const { dimensionLabel, entities, scope, selectedRegions } = props;

  const {
    data: inferenceResources,
    isLoading: isResourcesLoading,
    isError: isResourcesError,
  } = useResourcesQuery(
    dimensionLabel === 'model_id',
    'inference',
    {},
    undefined,
    undefined,
    getFilterFn('inference')
  );

  const {
    data: modelsResponse,
    isLoading: isModelsLoading,
    isError: isModelsError,
  } = useInferenceModelsQuery(dimensionLabel === 'model_id');

  // Build a map from model ID to model label
  const modelLabelMap = useMemo(() => {
    if (!modelsResponse?.data) return new Map<string, string>();
    return new Map(modelsResponse.data.map(({ id, label }) => [id, label]));
  }, [modelsResponse]);

  // Filter resources based on scope (entity/region/account)
  const filteredResources = useMemo(
    () =>
      scopeBasedFilteredResources({
        scope: scope ?? null,
        resources: inferenceResources ?? [],
        entities,
        selectedRegions,
      }),
    [scope, inferenceResources, entities, selectedRegions]
  );

  // Collect unique model IDs from the allowed_models of filtered resources.
  // A list is either ['*'] alone (all models) or one/many model IDs.
  // Every allowed ID is guaranteed an entry in the models catalog.
  // The API is the source of truth.
  const modelIds = useMemo(() => {
    if (
      isResourcesLoading ||
      isModelsLoading ||
      isResourcesError ||
      isModelsError ||
      !modelsResponse?.data
    ) {
      return [];
    }
    const allModelIds = modelsResponse.data.map(({ id }) => id);
    const ids = new Set<string>();
    for (const resource of filteredResources) {
      const list = resource.model_id ?? [];
      if (list.includes('*')) {
        // '*' alone means all models — one-shot add, then done with all keys.
        for (const id of allModelIds) {
          ids.add(id);
        }
        break;
      }
      for (const modelId of list) {
        ids.add(modelId);
      }
      // Gradual coverage: once all catalog models are collected
      // from specific keys, remaining keys cannot add anything new.
      // Catalog IDs are unique per API contract.
      if (ids.size === allModelIds.length) {
        break;
      }
    }
    return Array.from(ids);
  }, [
    filteredResources,
    modelsResponse,
    isResourcesLoading,
    isModelsLoading,
    isResourcesError,
    isModelsError,
  ]);

  // Map model IDs to label/value options
  const values = useMemo(
    () =>
      modelIds.map((id) => ({
        label: modelLabelMap.get(id) ?? id,
        value: id,
      })),
    [modelIds, modelLabelMap]
  );

  if (dimensionLabel !== 'model_id') {
    return { values: [], isLoading: false, isError: false };
  }

  return {
    values,
    isLoading: isResourcesLoading || isModelsLoading,
    isError: isResourcesError || isModelsError,
  };
}
