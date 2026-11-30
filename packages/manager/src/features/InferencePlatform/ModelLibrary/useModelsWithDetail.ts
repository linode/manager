import { inferenceQueries } from '@linode/queries';
import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { hasAnyPrice, mergeInferenceModel } from './modelLibraryUtils';

import type { Model } from './modelLibrary.types';
import type { InferenceModel } from '@linode/api-v4';

const needsDetail = (model: Model) => !hasAnyPrice(model) || !model.releasedAt;

/**
 * The list endpoint omits `prices` and release dates, which price and date
 * sorting need. Fills them from the per-model detail response; shares its query
 * key with ModelRow and ModelDetails, so each model is fetched once.
 */
export const useModelsWithDetail = (models: Model[]): Model[] => {
  const flags = useFlags();
  // The detail endpoint is beta-only, matching the gate in ModelRow.
  const isDetailsEnabled = Boolean(flags.inferencePlatform2026Beta);

  const details = useQueries({
    combine: (results) => results.map((result) => result.data),
    queries: models.map((model) => ({
      ...inferenceQueries.modelDetail(model.id),
      enabled: isDetailsEnabled && needsDetail(model) && Boolean(model.id),
      staleTime: 5 * 60 * 1000,
    })),
  }) as (InferenceModel | undefined)[];

  return useMemo(
    () =>
      models.map((model, index) => {
        const detail = details[index];
        if (!detail || !needsDetail(model)) {
          return model;
        }
        const merged = mergeInferenceModel(detail);
        return {
          ...model,
          ...(hasAnyPrice(model)
            ? {}
            : {
                priceInputCachedPerMillion: merged.priceInputCachedPerMillion,
                priceInputPerMillion: merged.priceInputPerMillion,
                priceOutputPerMillion: merged.priceOutputPerMillion,
              }),
          releasedAt: model.releasedAt || merged.releasedAt,
        };
      }),
    [models, details]
  );
};
