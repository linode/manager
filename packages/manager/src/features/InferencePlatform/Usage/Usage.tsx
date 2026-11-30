import {
  inferenceQueries,
  useInferenceQuotaUsageQuery,
  useInferenceUsageCreditsSummaryQuery,
  useInferenceUsageQuery,
  useProfile,
} from '@linode/queries';
import { Box, Paper, Stack } from '@linode/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import React from 'react';

import { SafeTabPanel } from 'src/components/Tabs/SafeTabPanel';
import { Tab } from 'src/components/Tabs/Tab';
import { TabList } from 'src/components/Tabs/TabList';
import { TabPanels } from 'src/components/Tabs/TabPanels';
import { Tabs } from 'src/components/Tabs/Tabs';
import { usePollingNow } from 'src/features/InferencePlatform/hooks/usePollingNow';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { CostSummary } from 'src/features/InferencePlatform/Usage/CostSummary/CostSummary';
import { CostSummaryCard } from 'src/features/InferencePlatform/Usage/CostSummary/CostSummaryCard';
import { InferenceUnitInfoBanner } from 'src/features/InferencePlatform/Usage/CostSummary/InferenceUnitInfoBanner';
import { InferenceUnitsByModel } from 'src/features/InferencePlatform/Usage/CostSummary/InferenceUnitsByModel';
import { InferenceUnitsByTokenType } from 'src/features/InferencePlatform/Usage/CostSummary/InferenceUnitsByTokenType';
import { InferenceUnitShare } from 'src/features/InferencePlatform/Usage/CostSummary/InferenceUnitShare';
import { ModelCostTable } from 'src/features/InferencePlatform/Usage/CostSummary/ModelCostTable';
import { TokenUsageVsIUs } from 'src/features/InferencePlatform/Usage/CostSummary/TokenUsageVsIUs';
import { DonutChartDynamic } from 'src/features/InferencePlatform/Usage/DonutChartDynamic/DonutChartDynamic';
import { FilterBar } from 'src/features/InferencePlatform/Usage/FilterBar/FilterBar';
import { MetricsHeader } from 'src/features/InferencePlatform/Usage/MetricsByToolbar/MetricsHeader';
import {
  DEFAULT_TIME_RANGE,
  getUsageTimeRangeLabel,
  getUsageTimeRangeRequest,
} from 'src/features/InferencePlatform/Usage/MetricsByToolbar/timeRange';
import { TokenLimitStatus } from 'src/features/InferencePlatform/Usage/TokenLimitStatus/TokenLimitStatus';
import { TokensUsedChart } from 'src/features/InferencePlatform/Usage/TokensUsedChart/TokensUsedChart';
import {
  CachedTokensChartDynamic,
  InputTokensChartDynamic,
  OutputTokensChartDynamic,
  UncachedInputTokensChartDynamic,
} from 'src/features/InferencePlatform/Usage/TokensUsedChart/TokensUsedChartVariants';
import {
  UsageDataProvider,
  useUsageData,
} from 'src/features/InferencePlatform/Usage/UsageDataContext';
import { useFlags } from 'src/hooks/useFlags';

import { getUncachedInputPayload, transformAllUsageData } from './usageUtils';

import type { InferenceUsage, InferenceUsageRequest } from '@linode/api-v4';
import type { ChartPayload } from 'src/features/InferencePlatform/Dashboard/UsageSection/chartUtils';
import type { FilterBarOption } from 'src/features/InferencePlatform/Usage/FilterBar/FilterBar';
import type { UsageTimeRange } from 'src/features/InferencePlatform/Usage/MetricsByToolbar/timeRange';
import type { MetricsSearch } from 'src/routes/inferencePlatform';

const USAGE_REFETCH_INTERVAL_MS = 5 * 60 * 1000;

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
  compactDisplay: 'short',
  maximumFractionDigits: 1,
  notation: 'compact',
});

const formatCompactMetric = (value: number) =>
  compactNumberFormatter.format(value).replace(/\.0([A-Z])$/, '$1');

const sumSeriesValues = (
  series: Array<{ id: string; values: Array<{ value: number }> }>
) =>
  series.reduce(
    (seriesTotal, entry) =>
      seriesTotal +
      entry.values.reduce((valueTotal, point) => valueTotal + point.value, 0),
    0
  );

/**
 * Per-bucket totals across every series, for the metric cards' sparklines.
 * Series can be sparse (a group may have no entry for some buckets), so
 * values are summed by time label rather than by array position. Buckets
 * are ordered the same way StackedBarChart orders its rows.
 */
const toSparkline = (payload: ChartPayload) => {
  const series = payload.series.filter((entry) => entry.id !== 'no-data');
  const totalsByTime = new Map<string, number>();
  for (const entry of series) {
    for (const point of entry.values) {
      totalsByTime.set(
        point.time,
        (totalsByTime.get(point.time) ?? 0) + point.value
      );
    }
  }
  return {
    labels: Array.from(totalsByTime.keys()),
    values: Array.from(totalsByTime.values()),
  };
};

const formatSparklineValue = (value: number) =>
  Math.round(value).toLocaleString('en-US');

/**
 * Share of input tokens served from cache, e.g. "62% cached". Returns
 * undefined when there's no input to divide by. Small non-zero shares show
 * as "<1%" so they don't read as zero.
 */
const formatCachedShare = (cached: number, input: number) => {
  if (input <= 0) {
    return undefined;
  }
  const percent = Math.min(100, Math.max(0, (cached / input) * 100));
  const label = percent > 0 && percent < 1 ? '<1' : String(Math.round(percent));
  return `${label}% cached`;
};

interface UsageContentProps {
  /** All groups without aggregation - for dropdown options */
  allGroups: Array<{ id: string; label: string }>;
  isLoading: boolean;
  metricsByValue: 'api-key' | 'model';
  /** Moves the polled "now" forward so refreshed requests include the latest usage */
  onAdvanceNow: () => void;
  onMetricsByChange: (value: 'api-key' | 'model') => void;
  onSelectionChange: (selection: FilterBarOption[]) => void;
  onTimeRangeChange: (range: UsageTimeRange) => void;
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  selectedValues: FilterBarOption[];
  timeRange: UsageTimeRange;
  usageRequest: InferenceUsageRequest;
}

const UsageContent = ({
  allGroups,
  isLoading,
  metricsByValue,
  onAdvanceNow,
  onMetricsByChange,
  onSelectionChange,
  onTimeRangeChange,
  selectedIds,
  selectedValues,
  timeRange,
  usageRequest,
}: UsageContentProps) => {
  const dynamicData = useUsageData();
  const flags = useFlags();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const handleRefresh = () => {
    // Move the date range's end up to the current time (new query keys fetch
    // themselves), and invalidate for ranges whose keys don't change.
    onAdvanceNow();
    queryClient.invalidateQueries({ queryKey: inferenceQueries.usage._def });
  };
  const { view } = useSearch({ strict: false }) as MetricsSearch;
  const isCostTabEnabled = Boolean(
    flags.inference2026LA && flags.inferenceUsageCostLA
  );
  const showCachedTokens = Boolean(flags.inferenceUsageCostLA);
  const subTabIndex = isCostTabEnabled && view === 'cost' ? 1 : 0;
  const handleSubTabChange = (index: number) =>
    navigate({
      replace: true,
      search: (prev) => ({
        ...prev,
        view: index === 1 ? ('cost' as const) : undefined,
      }),
      to: '/inference-platform/metrics',
    });

  // Block /metrics?view=cost when the Cost tab is unavailable.
  React.useEffect(() => {
    if (!isCostTabEnabled && view === 'cost') {
      navigate({
        replace: true,
        search: (prev) => ({ ...prev, view: undefined }),
        to: '/inference-platform/metrics',
      });
    }
  }, [isCostTabEnabled, view, navigate]);

  // Account-level credits, used by the Monthly Token Limit widget. Gated
  // behind the 2026 beta flag.
  // When `inferenceQuota` is enabled, prefer the new quota-usage endpoint
  // (GET /v4/inference/quotas/inference-limits-total/usage) over the beta
  // credits summary endpoint, normalizing its `{ limit, usage }` shape to the
  // `{ max_credits, used_credits }` shape `TokenLimitStatus` expects.
  const useNewQuotaApi = Boolean(flags.inferenceQuota);
  const isTokenLimitEnabled = Boolean(flags.inferencePlatform2026Beta);

  const { data: quotaUsage, isLoading: isQuotaUsageLoading } =
    useInferenceQuotaUsageQuery(
      'inference-limits-total',
      isTokenLimitEnabled && useNewQuotaApi
    );
  const { data: legacyCredits, isLoading: isLegacyCreditsLoading } =
    useInferenceUsageCreditsSummaryQuery(
      isTokenLimitEnabled && !useNewQuotaApi
    );

  const tokenLimit = useNewQuotaApi
    ? quotaUsage && {
        max_credits: quotaUsage.limit,
        used_credits: quotaUsage.usage,
      }
    : legacyCredits;
  const isTokenLimitLoading = useNewQuotaApi
    ? isQuotaUsageLoading
    : isLegacyCreditsLoading;

  // Check if we have real data or just the "no-data" placeholder
  const hasRealData = React.useMemo(() => {
    return (
      dynamicData.total.series.length > 0 &&
      dynamicData.total.series[0]?.id !== 'no-data'
    );
  }, [dynamicData.total.series]);

  // Options come from allGroups (non-aggregated), sorted alphabetically
  const filterOptions = React.useMemo(
    () => allGroups.map((g) => ({ label: g.label, value: g.id })),
    [allGroups]
  );

  // Determine active selection based on metricsBy
  const isModelView = metricsByValue === 'model';

  // Chart data is already filtered to the selected items.
  const uncachedData = React.useMemo(
    () => getUncachedInputPayload(dynamicData.input, dynamicData.cached),
    [dynamicData.input, dynamicData.cached]
  );

  const totalMetrics = React.useMemo(
    () => ({
      cachedTokens: sumSeriesValues(dynamicData.cached.series),
      inputTokens: sumSeriesValues(dynamicData.input.series),
      outputTokens: sumSeriesValues(dynamicData.output.series),
      totalRequests: sumSeriesValues(dynamicData.request.series),
      totalTokens: sumSeriesValues(dynamicData.total.series),
      uncachedTokens: sumSeriesValues(uncachedData.series),
    }),
    [
      dynamicData.cached.series,
      dynamicData.input.series,
      dynamicData.output.series,
      dynamicData.request.series,
      dynamicData.total.series,
      uncachedData.series,
    ]
  );

  // Per-bucket totals drawn as sparklines on the metric cards.
  const sparklines = React.useMemo(
    () => ({
      cached: toSparkline(dynamicData.cached),
      input: toSparkline(dynamicData.input),
      output: toSparkline(dynamicData.output),
      request: toSparkline(dynamicData.request),
      total: toSparkline(dynamicData.total),
      uncached: toSparkline(uncachedData),
    }),
    [
      dynamicData.cached,
      dynamicData.input,
      dynamicData.output,
      dynamicData.request,
      dynamicData.total,
      uncachedData,
    ]
  );

  // Dynamic labels based on metricsBy
  const groupByLabel = isModelView ? 'Model' : 'API Key';
  // Lowercased label for use mid-sentence (e.g. tooltips). "API Key" stays as-is
  // since it contains an acronym; only "Model" is lowercased.
  const groupByLabelLower = isModelView ? 'model' : 'API key';
  const donutLegendColumnProportions = [57, 22, 21];
  const periodLabel = getUsageTimeRangeLabel(timeRange);
  // Short ranges (e.g. 7 daily buckets) have room to label every bucket.
  const bucketCount = React.useMemo(
    () =>
      new Set(
        dynamicData.total.series.flatMap((series) =>
          series.values.map((point) => point.time)
        )
      ).size,
    [dynamicData.total.series]
  );
  const labelEveryBucket = bucketCount <= 12;

  return (
    <Stack gap={2} sx={{ p: 2 }}>
      <Paper sx={{ borderWidth: 0 }} variant="outlined">
        <MetricsHeader
          onRefresh={handleRefresh}
          onTimeRangeChange={onTimeRangeChange}
          timeRange={timeRange}
        />

        <FilterBar
          apiKeyOptions={filterOptions}
          metricsBy={metricsByValue}
          modelOptions={filterOptions}
          onApiKeyChange={onSelectionChange}
          onMetricsByChange={onMetricsByChange}
          onModelChange={onSelectionChange}
          selectedApiKeys={isModelView ? [] : selectedValues}
          selectedModels={isModelView ? selectedValues : []}
        />
      </Paper>

      <Tabs index={subTabIndex} onChange={handleSubTabChange}>
        <TabList>
          <Tab>Usage &amp; Traffic</Tab>
          {isCostTabEnabled && <Tab>Cost</Tab>}
        </TabList>
        <TabPanels>
          <SafeTabPanel index={0}>
            <Stack gap={2} sx={{ pt: 2 }}>
              {Boolean(flags.inferencePlatform2026Beta) && (
                <TokenLimitStatus
                  isLoading={isTokenLimitLoading}
                  tokenLimit={tokenLimit}
                  useQuotaApi={useNewQuotaApi}
                />
              )}

              {/* Grid with the same gap as the chart rows below, so every
                  half of the cards lines up with one chart. */}
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: {
                    lg: `repeat(${showCachedTokens ? 6 : 4}, minmax(0, 1fr))`,
                    xs: '1fr',
                  },
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Total Tokens Metric */}
                  <CostSummaryCard
                    isLoading={isLoading}
                    label="Total Tokens"
                    series={hasRealData ? sparklines.total.values : undefined}
                    seriesLabels={sparklines.total.labels}
                    seriesName="Tokens"
                    seriesValueFormatter={formatSparklineValue}
                    value={
                      hasRealData
                        ? formatCompactMetric(totalMetrics.totalTokens)
                        : 'No Data'
                    }
                  />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Total Input Tokens Metric */}
                  <CostSummaryCard
                    isLoading={isLoading}
                    label="Total Input Tokens"
                    series={hasRealData ? sparklines.input.values : undefined}
                    seriesLabels={sparklines.input.labels}
                    seriesName="Tokens"
                    seriesValueFormatter={formatSparklineValue}
                    value={
                      hasRealData
                        ? formatCompactMetric(totalMetrics.inputTokens)
                        : 'No Data'
                    }
                    valueSuffix={
                      showCachedTokens && hasRealData
                        ? formatCachedShare(
                            totalMetrics.cachedTokens,
                            totalMetrics.inputTokens
                          )
                        : undefined
                    }
                  />
                </Box>
                {showCachedTokens && (
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {/* Cached Input Tokens Metric */}
                    <CostSummaryCard
                      isLoading={isLoading}
                      label="Cached Input Tokens"
                      series={
                        hasRealData ? sparklines.cached.values : undefined
                      }
                      seriesLabels={sparklines.cached.labels}
                      seriesName="Tokens"
                      seriesValueFormatter={formatSparklineValue}
                      value={
                        hasRealData
                          ? formatCompactMetric(totalMetrics.cachedTokens)
                          : 'No Data'
                      }
                    />
                  </Box>
                )}
                {showCachedTokens && (
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {/* Uncached Input Tokens Metric */}
                    <CostSummaryCard
                      isLoading={isLoading}
                      label="Uncached Input Tokens"
                      series={
                        hasRealData ? sparklines.uncached.values : undefined
                      }
                      seriesLabels={sparklines.uncached.labels}
                      seriesName="Tokens"
                      seriesValueFormatter={formatSparklineValue}
                      value={
                        hasRealData
                          ? formatCompactMetric(totalMetrics.uncachedTokens)
                          : 'No Data'
                      }
                    />
                  </Box>
                )}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Output Tokens Metric */}
                  <CostSummaryCard
                    isLoading={isLoading}
                    label="Output Tokens"
                    series={hasRealData ? sparklines.output.values : undefined}
                    seriesLabels={sparklines.output.labels}
                    seriesName="Tokens"
                    seriesValueFormatter={formatSparklineValue}
                    value={
                      hasRealData
                        ? formatCompactMetric(totalMetrics.outputTokens)
                        : 'No Data'
                    }
                  />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Total Requests Metric */}
                  <CostSummaryCard
                    isLoading={isLoading}
                    label="Total Requests"
                    series={hasRealData ? sparklines.request.values : undefined}
                    seriesLabels={sparklines.request.labels}
                    seriesName="Requests"
                    seriesValueFormatter={formatSparklineValue}
                    value={
                      hasRealData
                        ? formatCompactMetric(totalMetrics.totalRequests)
                        : 'No Data'
                    }
                  />
                </Box>
              </Box>

              <Stack direction={{ lg: 'row', xs: 'column' }} gap={2}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {/* Tokens By Model/API Key over X time */}
                  <TokensUsedChart
                    chartCardTitle={`Tokens by ${groupByLabel}`}
                    chartCardTooltipText={`Number of tokens processed by each ${groupByLabelLower}, calculated as input tokens plus output tokens.`}
                    chartData={dynamicData.total}
                    isLoading={isLoading}
                    selectedSeriesId="all"
                    xAxisInterval={labelEveryBucket ? 1 : 2}
                  />
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <ChartCard
                    title={`Token Breakdown by ${groupByLabel}`}
                    tooltipText={`Percentage and number of tokens processed by each ${groupByLabelLower} during the selected time range.`}
                  >
                    {/* Tokens By Model/API Key totals over X time */}
                    <DonutChartDynamic
                      centerLabel={`${groupByLabel.toUpperCase()}\nTOKENS`}
                      height={214}
                      isLoading={isLoading}
                      legendColumnProportions={donutLegendColumnProportions}
                      legendValueFormatOptions={{
                        value2: {
                          compactDisplay: 'short',
                          maximumFractionDigits: 1,
                          notation: 'compact',
                        },
                      }}
                      periodLabel={periodLabel}
                      selectedSeriesId="all"
                    />
                  </ChartCard>
                </Box>
              </Stack>

              <Stack direction={{ lg: 'row', xs: 'column' }} gap={2}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <ChartCard
                    title={`Total Input Tokens by ${groupByLabel}`}
                    tooltipText={`Number of prompt tokens processed by each ${groupByLabelLower}, including cached input tokens.`}
                  >
                    {/* Total Input Tokens By Model/API Key over X time */}
                    <InputTokensChartDynamic
                      isLoading={isLoading}
                      selectedSeriesId="all"
                      xAxisInterval={labelEveryBucket ? 1 : undefined}
                    />
                  </ChartCard>
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <ChartCard
                    title={`Output Tokens by ${groupByLabel}`}
                    tooltipText={`Number of tokens generated by each ${groupByLabelLower} in response to prompts.`}
                  >
                    {/* Output Tokens By Model/API Key over X time */}
                    <OutputTokensChartDynamic
                      isLoading={isLoading}
                      selectedSeriesId="all"
                      xAxisInterval={labelEveryBucket ? 1 : undefined}
                    />
                  </ChartCard>
                </Box>
              </Stack>

              {showCachedTokens && (
                <Stack direction={{ lg: 'row', xs: 'column' }} gap={2}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <ChartCard
                      title={`Cached Input Tokens by ${groupByLabel}`}
                      tooltipText={`Number of input tokens served from cache for each ${groupByLabelLower}.`}
                    >
                      {/* Cached Input Tokens By Model/API Key over X time */}
                      <CachedTokensChartDynamic
                        isLoading={isLoading}
                        selectedSeriesId="all"
                        xAxisInterval={labelEveryBucket ? 1 : undefined}
                      />
                    </ChartCard>
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <ChartCard
                      title={`Uncached Input Tokens by ${groupByLabel}`}
                      tooltipText={`Number of input tokens not served from cache for each ${groupByLabelLower}, calculated as total input tokens minus cached input tokens.`}
                    >
                      {/* Uncached Input Tokens By Model/API Key over X time */}
                      <UncachedInputTokensChartDynamic
                        isLoading={isLoading}
                        selectedSeriesId="all"
                        xAxisInterval={labelEveryBucket ? 1 : undefined}
                      />
                    </ChartCard>
                  </Box>
                </Stack>
              )}

              <ChartCard
                title={`Requests by ${groupByLabel}`}
                tooltipText={`Number of inference requests sent to each ${groupByLabelLower}.`}
              >
                {/* Requests By Model/API Key over X time */}
                <TokensUsedChart
                  chartData={dynamicData.request}
                  isLoading={isLoading}
                  selectedSeriesId="all"
                  showChartCard={false}
                  tooltipTitle="Requests"
                  xAxisInterval={labelEveryBucket ? 1 : 2}
                />
              </ChartCard>
            </Stack>
          </SafeTabPanel>
          {isCostTabEnabled && (
            <SafeTabPanel index={1}>
              <Stack gap={2} sx={{ pt: 2 }}>
                <CostSummary
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
                <InferenceUnitInfoBanner />
                <ModelCostTable
                  metricsBy={metricsByValue}
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
                <InferenceUnitShare
                  metricsBy={metricsByValue}
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
                <TokenUsageVsIUs
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
                <InferenceUnitsByTokenType
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
                <InferenceUnitsByModel
                  metricsBy={metricsByValue}
                  selectedIds={selectedIds}
                  usageRequest={usageRequest}
                />
              </Stack>
            </SafeTabPanel>
          )}
        </TabPanels>
      </Tabs>
    </Stack>
  );
};

export const Usage = () => {
  const { data: profile } = useProfile();

  // Track grouping mode - affects API call and chart labels
  const [metricsByValue, setMetricsByValue] = React.useState<
    'api-key' | 'model'
  >('model');

  // Selected models or API keys (empty means all)
  const [selectedValues, setSelectedValues] = React.useState<FilterBarOption[]>(
    []
  );

  // Reset selection when switching between model and api-key views
  const handleMetricsByChange = React.useCallback(
    (value: 'api-key' | 'model') => {
      setMetricsByValue(value);
      setSelectedValues([]);
    },
    []
  );

  const [timeRange, setTimeRange] =
    React.useState<UsageTimeRange>(DEFAULT_TIME_RANGE);
  // Presets are relative to now, so their dates move forward on each poll.
  const { advanceNow, now } = usePollingNow(USAGE_REFETCH_INTERVAL_MS);
  const timeRangeRequest = React.useMemo(
    () => getUsageTimeRangeRequest(timeRange, now, profile?.timezone),
    [now, timeRange, profile?.timezone]
  );

  const usageRequest = React.useMemo<InferenceUsageRequest>(
    () => ({
      ...timeRangeRequest,
      group_by: metricsByValue === 'api-key' ? 'api-key' : 'model',
      include_time_series: true,
    }),
    [metricsByValue, timeRangeRequest]
  );

  // Fetch usage data from API with parameters
  // Client-side filtering is used when a specific model/key is selected
  const {
    data: apiUsageData,
    error: usageError,
    isError: isUsageError,
    isLoading,
  } = useInferenceUsageQuery(usageRequest, true, false);

  const isUsageNotFound = React.useMemo(() => {
    if (!isUsageError || !usageError) {
      return false;
    }

    return usageError.some((errorItem) => {
      const status = (errorItem as { status?: number }).status;
      const normalizedReason = errorItem.reason.trim().toLowerCase();

      return status === 404 || normalizedReason === 'not found';
    });
  }, [isUsageError, usageError]);

  // Transform API data to chart format in a single pass (more efficient than
  // calling transform 4 times - only iterates time_series once, constructs
  // Date objects once, and sorts once per group)
  // - With nothing selected: applies Top 5 + "Other" aggregation
  // - Otherwise: shows only the selected items' data
  const selectedIds = React.useMemo(
    () => selectedValues.map((option) => option.value),
    [selectedValues]
  );
  const {
    allGroups,
    cached: initialCachedData,
    input: initialInputData,
    output: initialOutputData,
    request: initialRequestData,
    total: initialTotalData,
  } = React.useMemo(() => {
    const usageDataForCharts = (isUsageNotFound ? undefined : apiUsageData) as
      | InferenceUsage
      | undefined;

    return transformAllUsageData(
      usageDataForCharts,
      metricsByValue,
      selectedIds,
      profile?.timezone
    );
  }, [
    apiUsageData,
    isUsageNotFound,
    metricsByValue,
    profile?.timezone,
    selectedIds,
  ]);

  return (
    <UsageDataProvider
      initialCachedData={initialCachedData}
      initialInputData={initialInputData}
      initialOutputData={initialOutputData}
      initialRequestData={initialRequestData}
      initialTotalData={initialTotalData}
    >
      <UsageContent
        allGroups={allGroups}
        isLoading={isLoading}
        metricsByValue={metricsByValue}
        onAdvanceNow={advanceNow}
        onMetricsByChange={handleMetricsByChange}
        onSelectionChange={setSelectedValues}
        onTimeRangeChange={setTimeRange}
        selectedIds={selectedIds}
        selectedValues={selectedValues}
        timeRange={timeRange}
        usageRequest={usageRequest}
      />
    </UsageDataProvider>
  );
};
