import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import { Box, Stack, Typography } from '@linode/ui';
import React from 'react';

import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import { StackedBarChart } from 'src/features/InferencePlatform/components/StackedBarChart';
import { SPEND_UNIT_DIVISORS } from 'src/features/InferencePlatform/Dashboard/QuotaSpendSection/spendUtils';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { transformAllUsageData } from 'src/features/InferencePlatform/Usage/usageUtils';
import { storage } from 'src/utilities/storage';

import { formatCost, formatIUs } from './costSummaryUtils';

import type { InferenceUsageRequest } from '@linode/api-v4';
import type { ChartPayload } from 'src/features/InferencePlatform/Dashboard/UsageSection/chartUtils';

const CHART_HEIGHT = 150;
const EMPTY_PAYLOAD: ChartPayload = { series: [] };

const compactFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  notation: 'compact',
});
// Payload values are raw inference units.
const formatAxisIUs = (rawUnits: number) =>
  compactFormatter.format(rawUnits / SPEND_UNIT_DIVISORS.iu);
const formatAxisCost = (rawUnits: number) =>
  `$${compactFormatter.format(rawUnits / SPEND_UNIT_DIVISORS.dollars)}`;

type Display = 'cost' | 'iu';

const DISPLAY_OPTIONS: Array<{ label: string; value: Display }> = [
  { label: 'Cost', value: 'cost' },
  { label: 'IUs', value: 'iu' },
];

// Chart names and tooltips for each category; `Total` has no token type.
const CATEGORIES = [
  { key: 'total', label: 'Total', tokens: undefined },
  { key: 'cached', label: 'Cached', tokens: 'cached input tokens' },
  { key: 'input', label: 'Input', tokens: 'input tokens' },
  { key: 'output', label: 'Output', tokens: 'output tokens' },
] as const;

const DISPLAY_TEXT: Record<
  Display,
  {
    formatAxis: (rawUnits: number) => string;
    formatTooltip: (rawUnits: number) => string;
    formatTotal: (rawUnits: number) => string;
    title: (label: string) => string;
    tooltip: (tokens: string | undefined, group: string) => string;
  }
> = {
  cost: {
    formatAxis: formatAxisCost,
    // Dollar values in tooltips always show two decimals.
    formatTooltip: formatCost,
    formatTotal: formatCost,
    title: (label) => `${label} List Cost`,
    tooltip: (tokens, group) =>
      `List cost ${tokens ? `of ${tokens} ` : ''}for each ${group} over the selected time range.`,
  },
  iu: {
    formatAxis: formatAxisIUs,
    formatTooltip: formatAxisIUs,
    formatTotal: (rawUnits) => `${formatIUs(rawUnits)} IUs`,
    title: (label) => `${label} Inference Units`,
    tooltip: (tokens, group) =>
      tokens
        ? `Inference units used for ${tokens} by each ${group} over the selected time range.`
        : `Inference units used by each ${group} over the selected time range.`,
  },
};

const sumPayload = (payload: ChartPayload) =>
  payload.series.reduce(
    (total, series) =>
      total + series.values.reduce((sum, point) => sum + point.value, 0),
    0
  );

interface IUChartCardProps {
  data: ChartPayload;
  /** Lowercased group noun for tooltips: "model" or "API key" */
  groupNoun: string;
  isLoading: boolean;
  label: string;
  tokens: string | undefined;
}

const IUChartCard = ({
  data,
  groupNoun,
  isLoading,
  label,
  tokens,
}: IUChartCardProps) => {
  const [display, setDisplay] = React.useState<Display>(() => {
    const stored = storage.aiModelChartDisplay.get(label);
    return DISPLAY_OPTIONS.some((option) => option.value === stored)
      ? (stored as Display)
      : 'iu';
  });
  const text = DISPLAY_TEXT[display];
  const total = sumPayload(data);

  return (
    <ChartCard
      action={
        <SegmentedToggle
          onSelect={(value) => {
            setDisplay(value as Display);
            storage.aiModelChartDisplay.set(label, value);
          }}
          options={DISPLAY_OPTIONS}
          selectedValue={display}
        />
      }
      padding={2}
      title={text.title(label)}
      tooltipText={text.tooltip(tokens, groupNoun)}
    >
      <Stack gap={2}>
        <Stack alignItems="baseline" direction="row" gap={1.5}>
          <Typography variant="body2">Total</Typography>
          <Typography sx={(t) => ({ font: t.font.bold })} variant="h3">
            {data.series.length > 0 ? text.formatTotal(total) : '--'}
          </Typography>
        </Stack>
        <StackedBarChart
          barWidth={13}
          data={data}
          height={CHART_HEIGHT}
          isLoading={isLoading}
          tooltipValueFormatter={text.formatTooltip}
          valueFormatter={text.formatAxis}
        />
      </Stack>
    </ChartCard>
  );
};

interface InferenceUnitsByModelProps {
  /** The grouping the page's filter bar is in */
  metricsBy: 'api-key' | 'model';
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

/** Total, cached, input and output inference units or list cost per bucket, stacked by model or API key. */
export const InferenceUnitsByModel = ({
  metricsBy,
  selectedIds,
  usageRequest,
}: InferenceUnitsByModelProps) => {
  const groupNoun = metricsBy === 'model' ? 'model' : 'API key';
  const { data: profile } = useProfile();
  const { data: iuUsage, isLoading } = useInferenceUsageQuery(
    { ...usageRequest, resource_metric: 'inference unit' },
    true,
    false
  );

  // Series are ranked by total IUs once, so a group keeps its colour across all four charts.
  const { cached, input, output, total } = React.useMemo(
    () =>
      iuUsage?.time_series?.length
        ? transformAllUsageData(
            iuUsage,
            metricsBy,
            selectedIds,
            profile?.timezone
          )
        : {
            cached: EMPTY_PAYLOAD,
            input: EMPTY_PAYLOAD,
            output: EMPTY_PAYLOAD,
            total: EMPTY_PAYLOAD,
          },
    [iuUsage, metricsBy, profile?.timezone, selectedIds]
  );

  const payloads = { cached, input, output, total };

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { lg: '1fr 1fr', xs: '1fr' },
      }}
    >
      {CATEGORIES.map(({ key, label, tokens }) => (
        <IUChartCard
          data={payloads[key]}
          groupNoun={groupNoun}
          isLoading={isLoading}
          key={key}
          label={label}
          tokens={tokens}
        />
      ))}
    </Box>
  );
};
