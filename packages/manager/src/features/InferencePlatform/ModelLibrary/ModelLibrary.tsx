import { Box, Stack } from '@linode/ui';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { FOOTER_HEIGHT } from 'src/features/Footer';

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

// 32px = pb of #main-content in Root.tsx, FOOTER_HEIGHT = the footer below it.
const MODEL_LIST_BOTTOM_VIEWPORT_GAP = FOOTER_HEIGHT + 32;

export const ModelLibrary = () => {
  const { isModelsLoading, models: rawModels } = useInferencePlatform();
  const filterContainerRef = useRef<HTMLDivElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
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
  const [modelListHeight, setModelListHeight] = useState<number>(320);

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

  useLayoutEffect(() => {
    const updateModelListHeight = () => {
      const filterContainer = filterContainerRef.current;
      const listContainer = listContainerRef.current;

      if (!filterContainer || !listContainer) {
        return;
      }

      const filterBottom = filterContainer.getBoundingClientRect().bottom;
      const listStyles = window.getComputedStyle(listContainer);
      const parsedPaddingBottom = Number.parseFloat(listStyles.paddingBottom);
      const paddingBottom = Number.isNaN(parsedPaddingBottom)
        ? 0
        : parsedPaddingBottom;
      // Gap the outer Stack applies between the filter bar and the list.
      const parsedRowGap = Number.parseFloat(listStyles.rowGap);
      const rowGap = Number.isNaN(parsedRowGap) ? 0 : parsedRowGap;

      const availableHeight = Math.floor(
        window.innerHeight -
          filterBottom -
          paddingBottom -
          rowGap -
          MODEL_LIST_BOTTOM_VIEWPORT_GAP
      );

      setModelListHeight(Math.max(240, availableHeight));
    };

    updateModelListHeight();

    const resizeObserver = new ResizeObserver(updateModelListHeight);

    if (filterContainerRef.current) {
      resizeObserver.observe(filterContainerRef.current);
    }

    if (listContainerRef.current) {
      resizeObserver.observe(listContainerRef.current);
    }

    window.addEventListener('resize', updateModelListHeight);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateModelListHeight);
    };
  }, []);

  return (
    <Stack gap={2} ref={listContainerRef} sx={{ pt: 1 }}>
      <Box ref={filterContainerRef}>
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
      </Box>

      <ModelList
        height={modelListHeight}
        isLoading={isModelsLoading}
        models={filteredModels}
      />
    </Stack>
  );
};
