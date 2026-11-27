import { Alias } from '@linode/design-language-system';
import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import { Box, CircleProgress, Stack, Typography, useTheme } from '@linode/ui';
import { DateTime } from 'luxon';
import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import { StackedBarChartTooltip } from 'src/features/InferencePlatform/components/StackedBarChart/StackedBarChartTooltip';
import { SPEND_UNIT_DIVISORS } from 'src/features/InferencePlatform/Dashboard/QuotaSpendSection/spendUtils';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { storage } from 'src/utilities/storage';

import {
  filterUsageToGroups,
  formatIUs,
  formatTableTokens,
  getTokenIuSeries,
  hasCachedData,
} from './costSummaryUtils';

import type { InferenceUsageRequest } from '@linode/api-v4';

type TokenType = 'all' | 'cached' | 'input' | 'output';

const TOKEN_TYPE_OPTIONS: Array<{ label: string; value: TokenType }> = [
  { label: 'All token types', value: 'all' },
  { label: 'Cached', value: 'cached' },
  { label: 'Input', value: 'input' },
  { label: 'Output', value: 'output' },
];

const SERIES_LABEL_PREFIX: Record<TokenType, string> = {
  all: '',
  cached: 'Cached ',
  input: 'Input ',
  output: 'Output ',
};

const [TOKENS_COLOR, IUS_COLOR] = Object.values(Alias.Chart.Categorical).map(
  (categoricalColor) => categoricalColor.Primary
);
const CHART_HEIGHT = 175;

const axisFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  notation: 'compact',
});

interface TokenUsageVsIUsProps {
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

export const TokenUsageVsIUs = ({
  selectedIds,
  usageRequest,
}: TokenUsageVsIUsProps) => {
  const theme = useTheme();
  const { data: profile } = useProfile();
  const [tokenType, setTokenType] = React.useState<TokenType>(() => {
    const stored = storage.aiTokenUsageTokenType.get();
    return TOKEN_TYPE_OPTIONS.some((option) => option.value === stored)
      ? (stored as TokenType)
      : 'all';
  });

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
  // With either source missing, missing values would chart as zeros.
  const hasError = isTokenUsageError || isIuUsageError;

  // Legacy `*_tokens` responses have no cached field, so only chart Cached
  // when both responses use the `resource_metric` format.
  const isCachedUnavailable =
    tokenType === 'cached' &&
    !(hasCachedData(tokenUsage) && hasCachedData(iuUsage));

  const points = React.useMemo(() => {
    if (hasError || isCachedUnavailable) {
      return [];
    }
    const isHourly = usageRequest.granularity === 'hour';
    return getTokenIuSeries(
      filterUsageToGroups(iuUsage, selectedIds),
      filterUsageToGroups(tokenUsage, selectedIds),
      tokenType === 'all' ? 'total' : tokenType
    ).map((point) => {
      const date = DateTime.fromISO(point.bucket, {
        zone: profile?.timezone,
      });
      return {
        ius: point.ius / SPEND_UNIT_DIVISORS.iu,
        label: date.toFormat(isHourly ? 'HH:mm' : 'MMM dd'),
        tokens: point.tokens,
      };
    });
  }, [
    hasError,
    isCachedUnavailable,
    iuUsage,
    profile?.timezone,
    selectedIds,
    tokenType,
    tokenUsage,
    usageRequest.granularity,
  ]);

  const totalTokens = points.reduce((sum, point) => sum + point.tokens, 0);
  const totalIUs = points.reduce((sum, point) => sum + point.ius, 0);
  const prefix = SERIES_LABEL_PREFIX[tokenType];
  const tickStyle = {
    fill: theme.tokens.alias.Content.Text.Secondary.Default,
    fontSize: 12,
  };

  return (
    <ChartCard
      action={
        <SegmentedToggle
          onSelect={(value) => {
            setTokenType(value as TokenType);
            storage.aiTokenUsageTokenType.set(value);
          }}
          options={TOKEN_TYPE_OPTIONS}
          selectedValue={tokenType}
        />
      }
      padding={2}
      title={`${prefix}Token Usage vs IUs`}
      tooltipText={`${prefix ? `${prefix}tokens` : 'Tokens'} processed and the inference units they used over the selected time range.`}
    >
      <Stack gap={2}>
        <Stack alignItems="baseline" direction="row" gap={1.5}>
          <Typography variant="body2">Total</Typography>
          <Typography sx={(t) => ({ font: t.font.bold })} variant="h2">
            {points.length > 0
              ? `${formatIUs(totalIUs * SPEND_UNIT_DIVISORS.iu)} IUs  ${formatTableTokens(totalTokens)} Tokens`
              : '--'}
          </Typography>
        </Stack>

        {isLoading ? (
          <Box
            sx={{
              alignItems: 'center',
              display: 'flex',
              height: CHART_HEIGHT,
              justifyContent: 'center',
            }}
          >
            <CircleProgress size="md" />
          </Box>
        ) : points.length === 0 ? (
          <Box
            sx={{
              alignItems: 'center',
              display: 'flex',
              height: CHART_HEIGHT,
              justifyContent: 'center',
            }}
          >
            <Typography>
              {hasError ? 'Usage data is currently unavailable.' : 'No Data'}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ height: CHART_HEIGHT, width: '100%' }}>
            <ResponsiveContainer height="100%" width="100%">
              <LineChart
                data={points}
                margin={{ bottom: 0, left: 0, right: 0, top: 8 }}
              >
                <CartesianGrid
                  stroke={theme.tokens.alias.Border.Normal}
                  strokeDasharray="3 3"
                  vertical={false}
                  yAxisId="tokens"
                />
                <XAxis
                  dataKey="label"
                  stroke={theme.tokens.alias.Border.Neutral}
                  tick={tickStyle}
                  tickLine={false}
                />
                <YAxis
                  axisLine={false}
                  tick={tickStyle}
                  tickFormatter={(value: number) => axisFormatter.format(value)}
                  tickLine={false}
                  width={48}
                  yAxisId="tokens"
                />
                <YAxis
                  axisLine={false}
                  orientation="right"
                  tick={tickStyle}
                  tickFormatter={(value: number) => axisFormatter.format(value)}
                  tickLine={false}
                  width={48}
                  yAxisId="ius"
                />
                {/* Same tooltip as the bar charts: swatches with primary-text
                    labels. Sorted so the left-axis series is first. */}
                <Tooltip
                  content={(props) => (
                    <StackedBarChartTooltip
                      active={props.active}
                      label={props.label}
                      payload={props.payload}
                      tooltipTitle={`${prefix}Token Usage vs IUs`}
                      valueFormatter={(value, seriesName) =>
                        seriesName?.includes('IUs')
                          ? formatIUs(value * SPEND_UNIT_DIVISORS.iu)
                          : formatTableTokens(value)
                      }
                    />
                  )}
                  itemSorter={(item) =>
                    String(item.name).includes('left axis') ? 0 : 1
                  }
                  wrapperStyle={{ zIndex: 1000 }}
                />
                {/* recharts 3 sorts legend items alphabetically by default,
                    which would put the right-axis IUs first. Custom content
                    matches the bar charts' legend chips (12px square swatch,
                    2px radius, 6px gap, 12px primary-colour label). */}
                <Legend
                  content={({ payload }) => (
                    <div
                      style={{
                        display: 'flex',
                        gap: 23,
                        justifyContent: 'center',
                        marginTop: 8,
                      }}
                    >
                      {payload?.map((entry) => (
                        <span
                          key={String(entry.value)}
                          style={{
                            alignItems: 'center',
                            color:
                              theme.tokens.alias.Content.Text.Primary.Default,
                            display: 'inline-flex',
                            fontSize: 12,
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              background: entry.color,
                              borderRadius: 2,
                              display: 'inline-block',
                              height: 12,
                              width: 12,
                            }}
                          />
                          {entry.value}
                        </span>
                      ))}
                    </div>
                  )}
                  itemSorter={(item) =>
                    String(item.value).includes('left axis') ? 0 : 1
                  }
                  verticalAlign="bottom"
                />
                <Line
                  dataKey="tokens"
                  dot={false}
                  isAnimationActive={false}
                  name={`${prefix}Tokens (left axis)`}
                  stroke={TOKENS_COLOR}
                  strokeWidth={2}
                  type="linear"
                  yAxisId="tokens"
                />
                <Line
                  dataKey="ius"
                  dot={false}
                  isAnimationActive={false}
                  name={`${prefix}IUs (right axis)`}
                  stroke={IUS_COLOR}
                  strokeWidth={2}
                  type="linear"
                  yAxisId="ius"
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Stack>
    </ChartCard>
  );
};
