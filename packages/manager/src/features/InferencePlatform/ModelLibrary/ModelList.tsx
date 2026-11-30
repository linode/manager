import { Select } from '@akamai/cds-components/react/Select';
import { Typography } from '@linode/ui';
import React, { useMemo, useState } from 'react';

import { storage } from 'src/utilities/storage';

import {
  ModelCard,
  ModelCardSkeleton,
} from '../components/ModelCard/ModelCard';
import { ModelRow, ModelRowHeader } from '../components/ModelCard/ModelRow';
import { ListDisplayStyleToggle } from './ListDisplayStyleToggle';
import { applyModelSort } from './modelLibraryUtils';
import styles from './ModelList.module.css';
import { useModelsWithDetail } from './useModelsWithDetail';

import type { Model, SortKey } from './modelLibrary.types';

type ViewMode = 'grid' | 'list';

interface ModelListProps {
  isLoading: boolean;
  models: Model[];
  selectedUseCaseTags?: string[];
}

// Every SortKey has an option, since list-view header sorting shares sortKey.
const SORT_OPTIONS: { label: string; value: SortKey }[] = [
  { label: 'Biggest Context', value: 'contextLength_desc' },
  { label: 'Smallest Context', value: 'contextLength_asc' },
  { label: 'Most Parameters', value: 'parameters_desc' },
  { label: 'Least Parameters', value: 'parameters_asc' },
  { label: 'Cached Price (Low to High)', value: 'priceCached_asc' },
  { label: 'Cached Price (High to Low)', value: 'priceCached_desc' },
  { label: 'Input Price (Low to High)', value: 'priceInput_asc' },
  { label: 'Input Price (High to Low)', value: 'priceInput_desc' },
  { label: 'Output Price (Low to High)', value: 'priceOutput_asc' },
  { label: 'Output Price (High to Low)', value: 'priceOutput_desc' },
  { label: 'Release Date', value: 'releaseDate_desc' },
  { label: 'Oldest Release', value: 'releaseDate_asc' },
  { label: 'Name (A-Z)', value: 'title_asc' },
  { label: 'Name (Z-A)', value: 'title_desc' },
  { label: 'Update Date', value: 'updateDate_desc' },
];

const DEFAULT_SORT: SortKey = 'releaseDate_desc';

// Matches the CDS Select input text (Nunito Sans 14px regular).
const SORT_SELECT_FONT = '400 14px "Nunito Sans"';
// Select chrome beside the text: left padding, gap, arrow icon, right padding, border.
const SORT_SELECT_CHROME_PX = 56;
const SORT_SELECT_TEXT_SCALE = 1.1;

/** Widest option label plus 10%, plus the Select's own chrome. */
const getSortSelectWidth = (): number | undefined => {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) {
    return undefined;
  }
  context.font = SORT_SELECT_FONT;
  const widestLabelPx = Math.max(
    ...SORT_OPTIONS.map((option) => context.measureText(option.label).width)
  );
  return Math.ceil(
    widestLabelPx * SORT_SELECT_TEXT_SCALE + SORT_SELECT_CHROME_PX
  );
};

export const ModelList = ({
  isLoading,
  models,
  selectedUseCaseTags,
}: ModelListProps) => {
  const [sortKey, setSortKey] = useState<SortKey>(DEFAULT_SORT);
  const [viewMode, setViewMode] = useState<ViewMode>(
    storage.aiModelsListViewType.get()
  );

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    storage.aiModelsListViewType.set(mode);
  };

  const modelsWithDetail = useModelsWithDetail(models);
  const sortedModels = applyModelSort(modelsWithDetail, sortKey);

  const sortSelectWidth = useMemo(getSortSelectWidth, []);

  const selectedSortOption =
    SORT_OPTIONS.find((o) => o.value === sortKey) ??
    SORT_OPTIONS.find((o) => o.value === DEFAULT_SORT);

  const isEmpty = !isLoading && models.length === 0;

  return (
    <div>
      <div className={styles.sortBar}>
        <ListDisplayStyleToggle
          onChange={handleViewModeChange}
          value={viewMode}
        />

        {/* List view sorts from the table header instead. Kept in layout, just
            hidden, so switching views doesn't change the bar's height. */}
        <div
          className={`${styles.sortSelect} ${
            viewMode === 'grid' ? '' : styles.sortSelectHidden
          }`}
          style={{ width: sortSelectWidth }}
        >
          <Select<{ label: string; value: SortKey }>
            aria-label="Sort by"
            data-pendo-id={`inference-model-library-sort-by-${sortKey}`}
            items={SORT_OPTIONS}
            onChange={(event) => {
              const option = event.detail as unknown as null | {
                label: string;
                value: SortKey;
              };
              if (option) {
                setSortKey(option.value);
              }
            }}
            selected={selectedSortOption}
            valueFn={(item) =>
              (item as { label: string; value: SortKey }).label
            }
          />
        </div>
      </div>

      <div>
        {/* Empty state */}
        {isEmpty && (
          <div className={styles.emptyState}>
            <Typography color="text.secondary" variant="body1">
              No models match your filters.
            </Typography>
          </div>
        )}

        {/* Grid / List */}
        {!isEmpty && (
          <div className={viewMode === 'list' ? styles.list : styles.grid}>
            {viewMode === 'list' && !isLoading && (
              <ModelRowHeader
                modelCount={models.length}
                onSortChange={setSortKey}
                sortKey={sortKey}
              />
            )}
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <ModelCardSkeleton key={i} />
                ))
              : sortedModels.map((model) =>
                  viewMode === 'grid' ? (
                    <ModelCard key={model.id} model={model} />
                  ) : (
                    <ModelRow
                      key={model.id}
                      model={model}
                      selectedUseCaseTags={selectedUseCaseTags}
                    />
                  )
                )}
          </div>
        )}
      </div>
    </div>
  );
};
