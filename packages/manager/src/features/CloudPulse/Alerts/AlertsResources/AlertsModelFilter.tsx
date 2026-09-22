import { Autocomplete } from '@linode/ui';
import React from 'react';

import type { AlertFilterKey } from './types';

interface ModelOption {
  label: string;
}

export interface AlertsModelFilterProps {
  handleFilterChange: (
    models: string[] | undefined,
    type: AlertFilterKey
  ) => void;
  modelOptions: string[];
}

export const AlertsModelFilter = React.memo(
  ({ handleFilterChange, modelOptions }: AlertsModelFilterProps) => {
    const [selectedModels, setSelectedModels] = React.useState<ModelOption[]>(
      []
    );
    const options = modelOptions.map((label) => ({ label }));

    const handleSelection = React.useCallback(
      (_: React.SyntheticEvent, models: ModelOption[]) => {
        setSelectedModels(models);
        handleFilterChange(
          models.length ? models.map(({ label }) => label) : undefined,
          'model'
        );
      },
      [handleFilterChange]
    );

    return (
      <Autocomplete
        autoHighlight
        clearOnBlur
        data-pendo-id="monitor-alerts-entity-details-Models"
        isOptionEqualToValue={(option, value) => option.label === value.label}
        label="Models"
        limitTags={1}
        multiple
        onChange={handleSelection}
        options={options}
        placeholder="Select Models"
        textFieldProps={{ hideLabel: true }}
        value={selectedModels}
      />
    );
  }
);
