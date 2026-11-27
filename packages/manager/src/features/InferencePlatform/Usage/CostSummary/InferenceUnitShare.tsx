import { Alias } from '@linode/design-language-system';
import { useInferenceUsageQuery } from '@linode/queries';
import { Box, CircleProgress, Select, Stack, Typography } from '@linode/ui';
import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { DonutChartTooltip } from 'src/features/InferencePlatform/components/DonutChart/DonutChartTooltip';
import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import { SPEND_UNIT_DIVISORS } from 'src/features/InferencePlatform/Dashboard/QuotaSpendSection/spendUtils';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { storage } from 'src/utilities/storage';

import {
  filterUsageToGroups,
  formatCost,
  formatIUs,
  formatTableTokens,
  getModelCostRows,
} from './costSummaryUtils';

import type { ModelCostRow } from './costSummaryUtils';
import type { InferenceUsageRequest } from '@linode/api-v4';

// Bars and donut slices take their colour from the same index into this palette.
const COLORS = Object.values(Alias.Chart.Categorical).map(
  (categoricalColor) => categoricalColor.Primary
);
const DONUT_SIZE = 180;
// Models beyond the selected count are grouped into one "Other" slice.
const DEFAULT_SERIES_COUNT = 5;
const SERIES_COUNT_OPTIONS = [
  { label: 'Show 5', value: 5 },
  { label: 'Show 7', value: 7 },
  { label: 'Show 10', value: 10 },
  { label: 'Show All', value: Infinity },
];

const percentFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
  style: 'percent',
});
const compactFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  notation: 'compact',
});

type ShareMetric = 'cost' | 'iu' | 'tokens';

const METRIC_OPTIONS: Array<{ label: string; value: ShareMetric }> = [
  { label: 'Cost', value: 'cost' },
  { label: 'Inference Units', value: 'iu' },
  { label: 'Tokens', value: 'tokens' },
];

// Slice values are raw inference units for cost and IUs, and tokens otherwise.
// `tooltip` takes the lowercased group noun ("model" or "API key").
const METRICS: Record<
  ShareMetric,
  {
    centerLabel: string;
    centerValue: (total: number) => string;
    format: (value: number) => string;
    pick: (row: ModelCostRow) => number;
    title: string;
    tooltip: (group: string) => string;
  }
> = {
  cost: {
    centerLabel: 'Total cost',
    centerValue: formatCost,
    format: formatCost,
    pick: (row) => row.ius.total,
    title: 'Share of Cost',
    tooltip: (group) =>
      `Share of list cost used by each ${group} during the selected time range.`,
  },
  iu: {
    centerLabel: 'Total IUs',
    centerValue: (total) =>
      compactFormatter.format(total / SPEND_UNIT_DIVISORS.iu),
    format: (value) => `${formatIUs(value)} IUs`,
    pick: (row) => row.ius.total,
    title: 'Share of Inference Units',
    tooltip: (group) =>
      `Share of inference units used by each ${group} during the selected time range.`,
  },
  tokens: {
    centerLabel: 'Total tokens',
    centerValue: (total) => compactFormatter.format(total),
    format: formatTableTokens,
    pick: (row) => row.tokens.total,
    title: 'Share of Tokens',
    tooltip: (group) =>
      `Share of tokens processed by each ${group} during the selected time range.`,
  },
};

interface InferenceUnitShareProps {
  /** The grouping the page's filter bar is in */
  metricsBy: 'api-key' | 'model';
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

export const InferenceUnitShare = ({
  metricsBy,
  selectedIds,
  usageRequest,
}: InferenceUnitShareProps) => {
  const groupNoun = metricsBy === 'model' ? 'model' : 'API key';
  const {
    data: tokenUsage,
    isError: isTokenUsageError,
    isLoading: isTokenUsageLoading,
  } = useInferenceUsageQuery(usageRequest, true, false);
  const {
    data: iuUsage,
    isError: isIuUsageError,
    isLoading: isIuUsageLoading,
  } = useInferenceUsageQuery(
    { ...usageRequest, resource_metric: 'inference unit' },
    true,
    false
  );
  // With either source missing, slice values would show as zeros.
  const hasError = isTokenUsageError || isIuUsageError;

  const [seriesCount, setSeriesCount] = React.useState(() => {
    const stored = storage.aiUnitShareSeriesCount.get();
    return SERIES_COUNT_OPTIONS.some((option) => option.value === stored)
      ? (stored as number)
      : DEFAULT_SERIES_COUNT;
  });

  const [metric, setMetric] = React.useState<ShareMetric>(() => {
    const stored = storage.aiUnitShareMetric.get();
    return METRIC_OPTIONS.some((option) => option.value === stored)
      ? (stored as ShareMetric)
      : 'iu';
  });
  const metricConfig = METRICS[metric];

  const slices = React.useMemo(() => {
    if (hasError) {
      return [];
    }
    const rows = getModelCostRows(
      filterUsageToGroups(iuUsage, selectedIds),
      filterUsageToGroups(tokenUsage, selectedIds)
    )
      .map((row) => ({
        id: row.id,
        label: row.label,
        value: METRICS[metric].pick(row),
      }))
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value);
    const top = rows.slice(0, seriesCount);
    const rest = rows.slice(seriesCount);
    if (rest.length > 0) {
      top.push({
        id: 'other',
        label: `Other (${rest.length} ${rest.length === 1 ? groupNoun : `${groupNoun}s`})`,
        value: rest.reduce((sum, row) => sum + row.value, 0),
      });
    }
    return top.map((slice, index) => ({
      ...slice,
      color: COLORS[index % COLORS.length],
    }));
  }, [
    groupNoun,
    hasError,
    iuUsage,
    metric,
    selectedIds,
    seriesCount,
    tokenUsage,
  ]);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const isLoading = isTokenUsageLoading || isIuUsageLoading;

  return (
    <ChartCard
      action={
        <Stack alignItems="center" direction="row" gap={2}>
          <Select
            hideLabel
            label={`Number of ${groupNoun}s to show`}
            onChange={(_e, option) => {
              const count = Number(option.value);
              setSeriesCount(count);
              storage.aiUnitShareSeriesCount.set(count);
            }}
            options={SERIES_COUNT_OPTIONS}
            sx={{
              '& .MuiInputBase-root': {
                fontSize: '0.775rem',
                height: 26,
              },
              mr: '20px',
              width: 92,
            }}
            value={
              SERIES_COUNT_OPTIONS.find(
                (option) => option.value === seriesCount
              ) ?? SERIES_COUNT_OPTIONS[0]
            }
          />
          <SegmentedToggle
            onSelect={(value) => {
              setMetric(value as ShareMetric);
              storage.aiUnitShareMetric.set(value);
            }}
            options={METRIC_OPTIONS}
            selectedValue={metric}
          />
        </Stack>
      }
      padding={2}
      paddingBottom="28px"
      paddingX={3}
      title={metricConfig.title}
      tooltipText={metricConfig.tooltip(groupNoun)}
    >
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircleProgress size="md" />
        </Box>
      ) : slices.length === 0 ? (
        <Typography sx={{ p: 4, textAlign: 'center' }}>
          {hasError
            ? 'Usage data is currently unavailable.'
            : 'No usage in this period.'}
        </Typography>
      ) : (
        <Stack gap={2}>
          <Stack alignItems="baseline" direction="row" gap={1.5}>
            <Typography variant="body2">Total</Typography>
            <Typography
              sx={(theme) => ({ font: theme.font.bold })}
              variant="h2"
            >
              {metricConfig.format(total)}
            </Typography>
          </Stack>

          <Stack
            alignItems="center"
            direction={{ md: 'row', xs: 'column' }}
            gap={4}
          >
            <Stack gap={1.5} sx={{ flex: 1, minWidth: 0, width: '100%' }}>
              {slices.map((slice) => (
                <Box
                  key={slice.id}
                  sx={{
                    alignItems: 'center',
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: '180px 1fr 56px 110px',
                  }}
                >
                  <Stack
                    alignItems="center"
                    direction="row"
                    gap={1}
                    sx={{ minWidth: 0 }}
                  >
                    <Box
                      sx={{
                        backgroundColor: slice.color,
                        flexShrink: 0,
                        height: 12,
                        width: 12,
                      }}
                    />
                    <Typography noWrap title={slice.label}>
                      {slice.label}
                    </Typography>
                  </Stack>
                  <Box
                    sx={(theme) => ({
                      backgroundColor:
                        theme.tokens.alias.Background.Neutralsubtle,
                      height: 16,
                    })}
                  >
                    <Box
                      sx={{
                        backgroundColor: slice.color,
                        height: '100%',
                        width: `${(slice.value / total) * 100}%`,
                      }}
                    />
                  </Box>
                  <Typography variant="body2">
                    {percentFormatter.format(slice.value / total)}
                  </Typography>
                  <Typography>{metricConfig.format(slice.value)}</Typography>
                </Box>
              ))}
            </Stack>

            <Box
              sx={{
                flexShrink: 0,
                height: DONUT_SIZE,
                position: 'relative',
                width: DONUT_SIZE,
              }}
            >
              <ResponsiveContainer height="100%" width="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    endAngle={-270}
                    innerRadius={66}
                    isAnimationActive={false}
                    nameKey="label"
                    outerRadius={DONUT_SIZE / 2}
                    startAngle={90}
                    stroke="none"
                  >
                    {slices.map((slice) => (
                      <Cell fill={slice.color} key={slice.id} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={(props) => (
                      <DonutChartTooltip
                        active={props.active}
                        payload={props.payload}
                        total={total}
                        valueFormatter={metricConfig.format}
                      />
                    )}
                    wrapperStyle={{ zIndex: 1000 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <Stack
                alignItems="center"
                sx={{
                  left: '50%',
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <Typography
                  sx={(theme) => ({ font: theme.font.bold })}
                  variant="h2"
                >
                  {metricConfig.centerValue(total)}
                </Typography>
                <Typography variant="body2">
                  {metricConfig.centerLabel}
                </Typography>
              </Stack>
            </Box>
          </Stack>
        </Stack>
      )}
    </ChartCard>
  );
};
