import { Alias } from '@linode/design-language-system';
import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import { Box, CircleProgress, Stack, Typography, useTheme } from '@linode/ui';
import { DateTime } from 'luxon';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { DonutChartTooltip } from 'src/features/InferencePlatform/components/DonutChart/DonutChartTooltip';
import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import { StackedBarChartTooltip } from 'src/features/InferencePlatform/components/StackedBarChart/StackedBarChartTooltip';
import { SPEND_UNIT_DIVISORS } from 'src/features/InferencePlatform/Dashboard/QuotaSpendSection/spendUtils';
import { ChartCard } from 'src/features/InferencePlatform/Usage/ChartCard/ChartCard';
import { storage } from 'src/utilities/storage';

import {
  filterUsageToGroups,
  formatIUs,
  getTokenIuSeries,
} from './costSummaryUtils';

import type { InferenceUsageRequest } from '@linode/api-v4';

// The bar legend and the donut slices share these colours.
const [CACHED_COLOR, INPUT_COLOR, OUTPUT_COLOR] = Object.values(
  Alias.Chart.Categorical
).map((categoricalColor) => categoricalColor.Primary);

const TOKEN_TYPES = [
  { color: CACHED_COLOR, key: 'cached', label: 'Cached IUs' },
  { color: INPUT_COLOR, key: 'input', label: 'Input IUs' },
  { color: OUTPUT_COLOR, key: 'output', label: 'Output IUs' },
] as const;

type TokenTypeFilter = 'all' | (typeof TOKEN_TYPES)[number]['key'];

const TOKEN_TYPE_OPTIONS: Array<{ label: string; value: TokenTypeFilter }> = [
  { label: 'All token types', value: 'all' },
  { label: 'Cached', value: 'cached' },
  { label: 'Input', value: 'input' },
  { label: 'Output', value: 'output' },
];

const HEADINGS: Record<TokenTypeFilter, { title: string; tooltip: string }> = {
  all: {
    title: 'Inference Units by Tokens',
    tooltip:
      'Inference units used for cached, input and output tokens over the selected time range.',
  },
  cached: {
    title: 'Inference Units by Cached Tokens',
    tooltip:
      'Inference units used for cached tokens over the selected time range.',
  },
  input: {
    title: 'Inference Units by Input Tokens',
    tooltip:
      'Inference units used for input tokens over the selected time range.',
  },
  output: {
    title: 'Inference Units by Output Tokens',
    tooltip:
      'Inference units used for output tokens over the selected time range.',
  },
};

const CHART_HEIGHT = 175;
// Same height as the bar chart, so the card doesn't shrink while loading or when empty.
const placeholderSx = {
  alignItems: 'center',
  display: 'flex',
  justifyContent: 'center',
  minHeight: CHART_HEIGHT + 40,
};
const DONUT_SIZE = 180;

const compactFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
  notation: 'compact',
});

interface InferenceUnitsByTokenTypeProps {
  /** Selected models or API keys; empty means all */
  selectedIds: string[];
  /** The page's usage request (time range and grouping) */
  usageRequest: InferenceUsageRequest;
}

export const InferenceUnitsByTokenType = ({
  selectedIds,
  usageRequest,
}: InferenceUnitsByTokenTypeProps) => {
  const theme = useTheme();
  const { data: profile } = useProfile();
  const [tokenType, setTokenType] = React.useState<TokenTypeFilter>(() => {
    const stored = storage.aiIuByTokenType.get();
    return TOKEN_TYPE_OPTIONS.some((option) => option.value === stored)
      ? (stored as TokenTypeFilter)
      : 'all';
  });
  const visibleTypes = TOKEN_TYPES.filter(
    (type) => tokenType === 'all' || type.key === tokenType
  );
  const { data: iuUsage, isLoading } = useInferenceUsageQuery(
    { ...usageRequest, resource_metric: 'inference unit' },
    true,
    false
  );

  // IUs per bucket.
  const points = React.useMemo(() => {
    const isHourly = usageRequest.granularity === 'hour';
    const selectedUsage = filterUsageToGroups(iuUsage, selectedIds);
    const cached = getTokenIuSeries(selectedUsage, undefined, 'cached');
    const output = getTokenIuSeries(selectedUsage, undefined, 'output');
    return getTokenIuSeries(selectedUsage, undefined, 'input').map(
      (point, index) => ({
        cached: (cached[index]?.ius ?? 0) / SPEND_UNIT_DIVISORS.iu,
        input: point.ius / SPEND_UNIT_DIVISORS.iu,
        label: DateTime.fromISO(point.bucket, {
          zone: profile?.timezone,
        }).toFormat(isHourly ? 'HH:mm' : 'MMM dd'),
        output: (output[index]?.ius ?? 0) / SPEND_UNIT_DIVISORS.iu,
      })
    );
  }, [iuUsage, profile?.timezone, selectedIds, usageRequest.granularity]);

  const slices = visibleTypes.map((type) => ({
    color: type.color,
    id: type.key,
    label: type.label,
    value: points.reduce((sum, point) => sum + point[type.key], 0),
  }));
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const tickStyle = {
    fill: theme.tokens.alias.Content.Text.Secondary.Default,
    fontSize: 12,
  };
  const hasData = !isLoading && total > 0;

  return (
    <ChartCard
      action={
        <SegmentedToggle
          onSelect={(value) => {
            setTokenType(value as TokenTypeFilter);
            storage.aiIuByTokenType.set(value);
          }}
          options={TOKEN_TYPE_OPTIONS}
          selectedValue={tokenType}
        />
      }
      padding={2}
      paddingRight={3}
      title={HEADINGS[tokenType].title}
      tooltipText={HEADINGS[tokenType].tooltip}
    >
      <Stack gap={2}>
        <Stack alignItems="baseline" direction="row" gap={1.5}>
          <Typography variant="body2">Total</Typography>
          <Typography sx={(t) => ({ font: t.font.bold })} variant="h2">
            {hasData
              ? `${formatIUs(total * SPEND_UNIT_DIVISORS.iu)} IUs`
              : '--'}
          </Typography>
        </Stack>

        {!hasData ? (
          <Box sx={placeholderSx}>
            {isLoading ? (
              <CircleProgress size="md" />
            ) : (
              <Typography>No inference unit usage in this period.</Typography>
            )}
          </Box>
        ) : (
          <Stack
            alignItems="center"
            direction={{ md: 'row', xs: 'column' }}
            gap={4}
          >
            <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
              <ResponsiveContainer height={CHART_HEIGHT + 40} width="100%">
                <BarChart
                  data={points}
                  margin={{ bottom: 0, left: 0, right: 0, top: 8 }}
                >
                  <CartesianGrid
                    stroke={theme.tokens.alias.Border.Normal}
                    strokeDasharray="3 3"
                    vertical={false}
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
                    tickFormatter={(value: number) =>
                      compactFormatter.format(value)
                    }
                    tickLine={false}
                    width={48}
                  />
                  {/* Same theme-aware tooltip as the other stacked bar charts. */}
                  <Tooltip
                    content={(props) => (
                      <StackedBarChartTooltip
                        active={props.active}
                        label={props.label}
                        payload={props.payload}
                        tooltipTitle={HEADINGS[tokenType].title}
                        valueFormatter={(value) =>
                          `${formatIUs(value * SPEND_UNIT_DIVISORS.iu)} IUs`
                        }
                      />
                    )}
                    wrapperStyle={{ zIndex: 1000 }}
                  />
                  <Legend iconType="square" verticalAlign="bottom" />
                  {visibleTypes.map((type) => (
                    <Bar
                      barSize={13}
                      dataKey={type.key}
                      fill={type.color}
                      isAnimationActive={false}
                      key={type.key}
                      name={type.label}
                      stackId="ius"
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </Box>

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
                    data={slices.filter((slice) => slice.value > 0)}
                    dataKey="value"
                    endAngle={-270}
                    innerRadius={66}
                    isAnimationActive={false}
                    nameKey="label"
                    outerRadius={DONUT_SIZE / 2}
                    startAngle={90}
                    stroke="none"
                  >
                    {slices
                      .filter((slice) => slice.value > 0)
                      .map((slice) => (
                        <Cell fill={slice.color} key={slice.id} />
                      ))}
                  </Pie>
                  <Tooltip
                    content={(props) => (
                      <DonutChartTooltip
                        active={props.active}
                        payload={props.payload}
                        total={total}
                        valueFormatter={(value) =>
                          `${formatIUs(value * SPEND_UNIT_DIVISORS.iu)} IUs`
                        }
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
                <Typography sx={(t) => ({ font: t.font.bold })} variant="h2">
                  {compactFormatter.format(total)}
                </Typography>
                <Typography variant="body2">Total IUs</Typography>
              </Stack>
            </Box>
          </Stack>
        )}
      </Stack>
    </ChartCard>
  );
};
