import { Stack, Typography } from '@linode/ui';
import React from 'react';

import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';

import { MultiSelectFilter } from './MultiSelectFilter';

export interface FilterBarOption {
  label: string;
  value: string;
}

const METRICS_BY_OPTIONS = [
  { label: 'Model', value: 'model' },
  { label: 'API Key', value: 'api-key' },
];

export interface FilterBarProps {
  apiKeyOptions: FilterBarOption[];
  metricsBy: 'api-key' | 'model';
  modelOptions: FilterBarOption[];
  onApiKeyChange: (options: FilterBarOption[]) => void;
  onMetricsByChange: (value: 'api-key' | 'model') => void;
  onModelChange: (options: FilterBarOption[]) => void;
  selectedApiKeys: FilterBarOption[];
  selectedModels: FilterBarOption[];
}

export const FilterBar = ({
  apiKeyOptions,
  metricsBy,
  modelOptions,
  onApiKeyChange,
  onMetricsByChange,
  onModelChange,
  selectedApiKeys,
  selectedModels,
}: FilterBarProps) => {
  const isModelView = metricsBy === 'model';

  return (
    <Stack
      alignItems="stretch"
      direction="row"
      flexWrap="wrap"
      gap="14px"
      sx={{ pb: 0, pl: 0, pr: 2, pt: 2 }}
    >
      <Stack
        alignItems="center"
        direction="row"
        gap={1.5}
        sx={(theme) => ({
          backgroundColor: theme.bg.app,
          flexShrink: 0,
          p: '14px',
        })}
      >
        <Typography
          sx={(theme) => ({ flexShrink: 0, font: theme.font.bold })}
          variant="body2"
        >
          Metrics by
        </Typography>
        <SegmentedToggle
          onSelect={(value) => onMetricsByChange(value as 'api-key' | 'model')}
          options={METRICS_BY_OPTIONS}
          selectedValue={metricsBy}
        />
      </Stack>

      {/* The selects shrink first (each down to 200px), then wrap onto their
          own line, so the bar fits any content width instead of overflowing. */}
      <Stack
        alignItems="center"
        direction="row"
        flexWrap="wrap"
        gap="14px"
        sx={{ flex: '1 1 auto', minWidth: 0 }}
      >
        {/* Model dropdown */}
        <Stack
          alignItems="center"
          direction="row"
          gap={1.5}
          sx={{ flex: '1 1 auto', minWidth: 0 }}
        >
          <Typography
            color={isModelView ? 'text.primary' : 'text.disabled'}
            sx={(theme) => ({ flexShrink: 0, font: theme.font.bold })}
            variant="body2"
          >
            Model
          </Typography>

          <MultiSelectFilter
            allLabel="All models"
            disabled={!isModelView}
            label="Model"
            onChange={onModelChange}
            options={modelOptions}
            pluralLabel="Models"
            selected={selectedModels}
          />
        </Stack>

        {/* API Key dropdown */}
        <Stack
          alignItems="center"
          direction="row"
          gap={1.5}
          sx={{ flex: '1 1 auto', minWidth: 0 }}
        >
          <Typography
            color={!isModelView ? 'text.primary' : 'text.disabled'}
            sx={(theme) => ({ flexShrink: 0, font: theme.font.bold })}
            variant="body2"
          >
            Inference API Key
          </Typography>
          <MultiSelectFilter
            allLabel="All API keys"
            disabled={isModelView}
            label="API key"
            onChange={onApiKeyChange}
            options={apiKeyOptions}
            pluralLabel="API Keys"
            selected={selectedApiKeys}
          />
        </Stack>
      </Stack>
    </Stack>
  );
};
