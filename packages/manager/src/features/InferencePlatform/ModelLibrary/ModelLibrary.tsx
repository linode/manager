import { Stack } from '@linode/ui';
import React, { useMemo, useRef, useState } from 'react';

import { useInferencePlatform } from '../InferencePlatformContext';
import { ModelFilter } from './ModelFilter/ModelFilter';
// import { INFERENCE_MODEL_STUBS } from './modelLibrary.supplementary-EXTRA';
import {
  applyModelFilters,
  getContextTickValues,
  getInputModes,
  getLanguages,
  getOutputModes,
  getParameterTickValues,
  getProviders,
  getUseCaseTags,
  mergeInferenceModel,
} from './modelLibraryUtils';
import { ModelList } from './ModelList';
import { useResponsiveTickCount } from './useResponsiveTickCount';

import type { ModelFilterState } from './modelLibrary.types';

const DEFAULT_FILTER_STATE: ModelFilterState = {
  inputModes: [],
  isServerless: false,
  languages: [],
  maxContextLengthK: null,
  maxParametersB: null,
  minContextLengthK: 8,
  minParametersB: 1,
  outputModes: [],
  providerLabel: null,
  searchQuery: '',
  useCaseTags: [],
};

export const ModelLibrary = () => {
  const { isModelsLoading, models: rawModels } = useInferencePlatform();
  const sliderWidthRef = useRef<HTMLDivElement | null>(null);

  const inferenceModels = useMemo(
    () => [
      ...rawModels,
      // ...INFERENCE_MODEL_STUBS.filter((s) => !apiIds.has(s.id)),
    ],
    [rawModels]
  );
  const models = useMemo(
    () => inferenceModels.map(mergeInferenceModel),
    [inferenceModels]
  );
  const [filterState, setFilterState] =
    useState<ModelFilterState>(DEFAULT_FILTER_STATE);

  const handleFilterChange = (next: Partial<ModelFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...next }));
  };

  const filteredModels = applyModelFilters(models, filterState);
  const providers = getProviders(models);
  const languages = getLanguages(models);
  const inputModes = getInputModes(models);
  const outputModes = getOutputModes(models);
  const useCaseTags = getUseCaseTags(models);
  // Slider ticks derive from the current model set and rendered slider width.
  const tickCount = useResponsiveTickCount(sliderWidthRef);
  const parameterValues = useMemo(
    () => getParameterTickValues(models, tickCount),
    [models, tickCount]
  );
  const contextValues = useMemo(
    () => getContextTickValues(models, tickCount),
    [models, tickCount]
  );

  return (
    <Stack gap={2} sx={{ pt: 1 }}>
      <ModelFilter
        contextValues={contextValues}
        filterState={filterState}
        inputModes={inputModes}
        languages={languages}
        onFilterChange={handleFilterChange}
        outputModes={outputModes}
        parameterValues={parameterValues}
        providers={providers}
        sliderWidthRef={sliderWidthRef}
        useCaseTags={useCaseTags}
      />

      <ModelList
        isLoading={isModelsLoading}
        models={filteredModels}
        selectedUseCaseTags={filterState.useCaseTags}
      />
    </Stack>
  );
};
