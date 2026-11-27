import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import { Stack } from '@linode/ui';
import { DateTime } from 'luxon';
import React from 'react';

import { CostSummaryCard } from './CostSummaryCard';
import {
  formatCost,
  formatIUs,
  formatTableTokens,
  hasCachedData,
  summarizeCost,
} from './costSummaryUtils';

import type { InferenceUsageRequest } from '@linode/api-v4';

const NO_DATA = 'No Data';
// Shown for values the usage API doesn't provide yet (cached tokens).
const NOT_AVAILABLE = '--';

interface CostSummaryProps {
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

export const CostSummary = ({
  selectedIds,
  usageRequest,
}: CostSummaryProps) => {
  // Polling comes from the page's moving time range, so the hooks' own intervals are off.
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
  const isLoading = isTokenUsageLoading || isIuUsageLoading;
  // With either source missing we can't distinguish real zeros from gaps, so
  // show the cards' No Data state instead of misleading zero values.
  const hasError = isTokenUsageError || isIuUsageError;
  // The legacy `*_tokens` schema has no `cached_tokens` field, so when the
  // token-side query isn't using the new `resource_metric` fields, "cached
  // tokens" isn't zero - it's not available.
  const tokenHasCached = hasCachedData(tokenUsage);
  const { data: profile } = useProfile();

  const summary = React.useMemo(
    () =>
      hasError ? undefined : summarizeCost(iuUsage, tokenUsage, selectedIds),
    [hasError, iuUsage, selectedIds, tokenUsage]
  );

  // Time labels for the sparkline tooltips, matching the page's other charts.
  const isHourly = usageRequest.granularity === 'hour';
  const seriesLabels = React.useMemo(
    () =>
      summary?.buckets.map((bucket) =>
        DateTime.fromISO(bucket, { zone: profile?.timezone }).toFormat(
          isHourly ? 'HH:mm' : 'MMM dd'
        )
      ),
    [summary, profile?.timezone, isHourly]
  );

  const cardProps = (category: 'cached' | 'input' | 'output' | 'total') => ({
    details: summary
      ? [
          category === 'cached' && !tokenHasCached
            ? NOT_AVAILABLE
            : `${formatTableTokens(summary.tokenTotals[category])} tokens`,
          `${formatIUs(summary.iuTotals[category])} IUs`,
        ]
      : undefined,
    isLoading,
    series: summary?.iuSeries[category],
    seriesLabels,
    seriesName: 'Cost',
    seriesValueFormatter: (value: number) =>
      `${formatCost(value)} · ${formatIUs(value)} IUs`,
    value: summary ? formatCost(summary.iuTotals[category]) : NO_DATA,
  });

  return (
    <Stack direction={{ lg: 'row', xs: 'column' }} gap={2}>
      <CostSummaryCard
        {...cardProps('cached')}
        label="Cached token cost (at list)"
      />
      <CostSummaryCard
        {...cardProps('input')}
        label="Input token cost (at list)"
      />
      <CostSummaryCard
        {...cardProps('output')}
        label="Output token cost (at list)"
      />
      <CostSummaryCard {...cardProps('total')} label="Total cost (at list)" />
    </Stack>
  );
};
