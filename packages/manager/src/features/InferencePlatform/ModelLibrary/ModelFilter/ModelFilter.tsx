import React from 'react';

import { ActiveFilters } from './ActiveFilters';
import { InputModesFilter } from './InputModesFilter';
import { MaxContextFilter } from './MaxContextFilter';
import styles from './ModelFilter.module.css';
import { OutputModesFilter } from './OutputModesFilter';
import { ParametersFilter } from './ParametersFilter';
import { ProviderFilter } from './ProviderFilter';
import { SearchFilter } from './SearchFilter';
import { UseCaseFilter } from './UseCaseFilter';

import type { ModelFilterState } from '../modelLibrary.types';

interface ModelFilterProps {
  contextValues: number[];
  filterState: ModelFilterState;
  inputModes: string[];
  languages: string[];
  onFilterChange: (next: Partial<ModelFilterState>) => void;
  outputModes: string[];
  parameterValues: number[];
  providers: string[];
  sliderWidthRef: React.RefObject<HTMLDivElement | null>;
  useCaseTags: string[];
}

export const ModelFilter = ({
  contextValues,
  filterState,
  inputModes,
  // Not currently rendered; the Languages dropdown is hidden for now.
  languages: _languages,
  onFilterChange,
  outputModes,
  parameterValues,
  providers,
  sliderWidthRef,
  useCaseTags,
}: ModelFilterProps) => {
  return (
    <div className={styles.panel}>
      {/* Top row: Search / Parameters / Max Context */}
      <div className={styles.topRow}>
        {/* Search */}
        <SearchFilter
          onFilterChange={onFilterChange}
          searchQuery={filterState.searchQuery}
        />

        {/* Parameters range slider */}
        <ParametersFilter
          maxParametersB={filterState.maxParametersB}
          minParametersB={filterState.minParametersB}
          onFilterChange={onFilterChange}
          parameterValues={parameterValues}
        />

        {/* Context length range slider */}
        <MaxContextFilter
          contextValues={contextValues}
          maxContextLengthK={filterState.maxContextLengthK}
          minContextLengthK={filterState.minContextLengthK}
          onFilterChange={onFilterChange}
          sliderWidthRef={sliderWidthRef}
        />
      </div>

      {/* Filter controls row: Provider / Use Case / Input Modes / Output Modes */}
      <div className={styles.controlsRow}>
        {/* Provider dropdown */}
        <ProviderFilter
          onFilterChange={onFilterChange}
          providerLabel={filterState.providerLabel}
          providers={providers}
        />

        {/* Use-case tags multi-select */}
        <UseCaseFilter
          onFilterChange={onFilterChange}
          selectedUseCaseTags={filterState.useCaseTags}
          useCaseTags={useCaseTags}
        />

        {/* Input modes multi-select */}
        <InputModesFilter
          inputModes={inputModes}
          onFilterChange={onFilterChange}
          selectedInputModes={filterState.inputModes}
        />

        {/* Output modes multi-select */}
        <OutputModesFilter
          onFilterChange={onFilterChange}
          outputModes={outputModes}
          selectedOutputModes={filterState.outputModes}
        />
      </div>

      <ActiveFilters
        contextValues={contextValues}
        inputModes={filterState.inputModes}
        isServerless={filterState.isServerless}
        languages={filterState.languages}
        maxContextLengthK={filterState.maxContextLengthK}
        maxParametersB={filterState.maxParametersB}
        minContextLengthK={filterState.minContextLengthK}
        minParametersB={filterState.minParametersB}
        onFilterChange={onFilterChange}
        outputModes={filterState.outputModes}
        parameterValues={parameterValues}
        providerLabel={filterState.providerLabel}
        searchQuery={filterState.searchQuery}
        useCaseTags={filterState.useCaseTags}
      />
    </div>
  );
};
