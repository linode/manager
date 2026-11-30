import { Select } from '@akamai/cds-components/react/Select';
import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import React from 'react';

import { getExtraPresets, isMSWEnabled } from 'src/dev-tools/utils';
import { StackedBarChart } from 'src/features/InferencePlatform/components/StackedBarChart';
import { transformApiDataToChartPayload } from 'src/features/InferencePlatform/Usage/usageUtils';

import { Box, Paper, Stack, Typography } from '../../components';
import { filterChartPayloadBySeries } from './chartUtils';
import { DynamicChartUpdate } from './DynamicChartUpdate';
import styles from './UsageSection.module.css';

const TOKEN_USAGE_REFETCH_INTERVAL_MS = 10 * 60 * 1000;
const SERIES_PENDO_TOKENS: Record<string, string> = {
  all: 'All',
  other: 'Other',
};

export const UsageSection = () => {
  const { data: profile } = useProfile();

  // Check if Usage mock is enabled (evaluated at render time)
  const useMockAnimation =
    isMSWEnabled && getExtraPresets().includes('inferencePlatform:usage');

  // Fetch usage data from API (MSW intercepts when mock is enabled)
  // Explicit params to avoid relying on server defaults
  const { data: apiUsageData, isLoading } = useInferenceUsageQuery(
    {
      granularity: 'hour',
      group_by: 'model',
      include_time_series: true,
    },
    true,
    TOKEN_USAGE_REFETCH_INTERVAL_MS
  );

  // Transform data: use API data when available, fall back to minimal "no data" placeholder
  const transformedData = React.useMemo(() => {
    return transformApiDataToChartPayload(
      apiUsageData,
      'total',
      'model',
      profile?.timezone
    );
  }, [apiUsageData, profile?.timezone]);

  // Map each series ID to its position in the array (for consistent colors)
  const seriesColorIndices = React.useMemo(() => {
    const indices: Record<string, number> = {};
    transformedData.series.forEach((series, index) => {
      indices[series.id] = index;
    });
    return indices;
  }, [transformedData.series]);

  const seriesOptions = React.useMemo(() => {
    return [
      { label: 'All series', value: 'all' },
      ...transformedData.series
        .filter((series) => series.id !== 'no-data')
        .map((series) => ({
          label: series.label,
          value: series.id,
        })),
    ];
  }, [transformedData]);

  const [selectedSeriesId, setSelectedSeriesId] = React.useState(
    seriesOptions[0]
  );

  return (
    <Paper className={styles.usageSection}>
      <Paper className={styles.usageSectionContent}>
        <Stack className={styles.usageSectionHeader} direction="row">
          <Typography className={styles.headerText}>Token Usage</Typography>

          <Box className={styles.selectWrapper}>
            <Select<{ label: string; value: string }>
              aria-label="Series"
              data-pendo-id={`inference-serverless-token-usage-chart-${SERIES_PENDO_TOKENS[selectedSeriesId.value] ?? selectedSeriesId.value}`}
              items={seriesOptions}
              onChange={(event) => {
                const option = event.detail as unknown as null | {
                  label: string;
                  value: string;
                };
                if (option) {
                  setSelectedSeriesId(option);
                }
              }}
              selected={selectedSeriesId}
              valueFn={(item) =>
                (item as { label: string; value: string }).value
              }
            />
          </Box>
        </Stack>

        {useMockAnimation ? (
          <DynamicChartUpdate
            barWidth={13}
            chartComponent={StackedBarChart}
            data={transformedData}
            height={150}
            isLoading={isLoading}
            selectedSeriesId={selectedSeriesId.value}
            seriesColorIndices={seriesColorIndices}
            stacked={true}
            tooltipTitle="Tokens Used"
            updateIntervalMs={TOKEN_USAGE_REFETCH_INTERVAL_MS}
          />
        ) : (
          <StackedBarChart
            barWidth={13}
            data={filterChartPayloadBySeries(
              transformedData,
              selectedSeriesId.value
            )}
            height={150}
            isLoading={isLoading}
            seriesColorIndices={seriesColorIndices}
            stacked={true}
            tooltipTitle="Tokens Used"
          />
        )}
      </Paper>
    </Paper>
  );
};
