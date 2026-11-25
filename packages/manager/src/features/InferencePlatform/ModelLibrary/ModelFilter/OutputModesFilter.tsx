import { Autocomplete, Box } from '@linode/ui';
import React from 'react';

import { ModelFeatureChip as ActiveFilterChip } from '../../components/ModelFeatureChip';
import { renderPendoFilterOption } from './renderPendoFilterOption';

import type { ModelFilterState } from '../modelLibrary.types';

interface OutputModesFilterProps {
  limitTags?: number;
  onFilterChange: (next: Partial<ModelFilterState>) => void;
  outputModes: string[];
  selectedOutputModes: string[];
}

export const OutputModesFilter = ({
  limitTags = 1,
  onFilterChange,
  outputModes,
  selectedOutputModes,
}: OutputModesFilterProps) => {
  const options = outputModes.map((m) => ({ label: m, value: m }));
  const selectedOptions = selectedOutputModes.map((m) => ({
    label: m,
    value: m,
  }));

  return (
    <Box sx={{ flex: '1 1 0', minWidth: 200 }}>
      <Autocomplete
        getOptionDisabled={(option) =>
          selectedOutputModes.includes(
            (option as { label: string; value: string }).value
          )
        }
        label="Output Modes"
        limitTags={limitTags}
        multiple
        onChange={(_, value) => {
          const unique = Array.from(
            new Map(
              (value as { label: string; value: string }[]).map((o) => [
                o.value,
                o,
              ])
            ).values()
          );
          onFilterChange({ outputModes: unique.map((o) => o.value) });
        }}
        options={options}
        placeholder={
          selectedOptions.length === 0 ? 'All output modes' : undefined
        }
        renderOption={renderPendoFilterOption(
          'inference-model-library-filter-by-output-modes'
        )}
        renderTags={(tagValue, getTagProps) => {
          const displayed = tagValue.slice(0, limitTags);
          const hiddenCount = tagValue.length - limitTags;
          return (
            <>
              {displayed.map((option, index) => {
                const { key, onDelete } = getTagProps({ index });
                return (
                  <ActiveFilterChip
                    key={key}
                    label={(option as { label: string }).label}
                    onDelete={() => onDelete({} as React.SyntheticEvent)}
                    type="outputModes"
                  />
                );
              })}
              {hiddenCount > 0 && (
                <span style={{ fontSize: 13, marginLeft: 4 }}>
                  {`+${hiddenCount}`}
                </span>
              )}
            </>
          );
        }}
        textFieldProps={{
          inputProps: {
            'data-pendo-id': `inference-model-library-filter-by-output-modes-${[...selectedOutputModes].sort().join(',') || 'All'}`,
          },
        }}
        value={selectedOptions}
      />
    </Box>
  );
};
