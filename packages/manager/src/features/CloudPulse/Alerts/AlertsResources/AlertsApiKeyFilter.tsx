import { Autocomplete } from '@linode/ui';
import React from 'react';

import type { AlertFilterKey } from './types';

interface ApiKeyOption {
  label: string;
}

export interface AlertsApiKeyFilterProps {
  apiKeyOptions: string[];
  handleFilterChange: (
    apiKeys: string[] | undefined,
    type: AlertFilterKey
  ) => void;
}

export const AlertsApiKeyFilter = React.memo(
  ({ apiKeyOptions, handleFilterChange }: AlertsApiKeyFilterProps) => {
    const [selectedApiKeys, setSelectedApiKeys] = React.useState<
      ApiKeyOption[]
    >([]);
    const options = apiKeyOptions.map((label) => ({ label }));

    const handleSelection = React.useCallback(
      (_: React.SyntheticEvent, apiKeys: ApiKeyOption[]) => {
        setSelectedApiKeys(apiKeys);
        handleFilterChange(
          apiKeys.length ? apiKeys.map(({ label }) => label) : undefined,
          'apiKey'
        );
      },
      [handleFilterChange]
    );

    return (
      <Autocomplete
        autoHighlight
        clearOnBlur
        data-pendo-id="monitor-alerts-entity-details-APIKeys"
        isOptionEqualToValue={(option, value) => option.label === value.label}
        label="API Keys"
        limitTags={1}
        multiple
        onChange={handleSelection}
        options={options}
        placeholder="Select API Keys"
        textFieldProps={{ hideLabel: true }}
        value={selectedApiKeys}
      />
    );
  }
);
