import { useInferenceUsageQuery, useProfile } from '@linode/queries';
import React from 'react';

import ArrowDownIcon from 'src/features/InferencePlatform/assets/icons/arrow-down.svg';
import { SegmentedToggle } from 'src/features/InferencePlatform/components/SegmentedToggle/SegmentedToggle';
import { StackedBarChart } from 'src/features/InferencePlatform/components/StackedBarChart';
import { usePollingNow } from 'src/features/InferencePlatform/hooks/usePollingNow';
import { storage } from 'src/utilities/storage';

import { Paper, Typography } from '../../components';
import styles from './SpendCard.module.css';
import {
  formatSpendTotal,
  formatSpendValue,
  getLastSevenDaysRange,
  getPreviousSevenDaysRange,
  getSpendChange,
  getSpendSummaryTotal,
  toSpendChartPayload,
} from './spendUtils';

import type { SpendUnit } from './spendUtils';
import type { InferenceUsageRequest } from '@linode/api-v4';

const UNIT_OPTIONS = [
  { label: '$', value: 'dollars' },
  { label: 'IU', value: 'iu' },
];

const CHANGE_CLASS_NAMES = {
  down: styles.changeDown,
  flat: styles.changeFlat,
  up: styles.changeUp,
};

const SPEND_REFETCH_INTERVAL_MS = 12 * 60 * 1000;

const buildUsageRequest = (
  range: Pick<InferenceUsageRequest, 'end_date' | 'start_date'>,
  includeTimeSeries: boolean
): InferenceUsageRequest => ({
  ...range,
  granularity: 'day',
  group_by: 'model',
  include_breakdown: false,
  include_time_series: includeTimeSeries,
  resource_metric: 'inference unit',
});

export const SpendCard = () => {
  const { data: profile } = useProfile();
  const [unit, setUnit] = React.useState<SpendUnit>(() =>
    storage.aiSpendUnit.get()
  );
  const now = usePollingNow(SPEND_REFETCH_INTERVAL_MS).now;
  const dateRanges = React.useMemo(
    () => ({
      current: getLastSevenDaysRange(now),
      previous: getPreviousSevenDaysRange(now),
    }),
    [now]
  );

  // One request serves both views; the toggle only changes the divisor.
  // Polling comes from the moving date range, so the hook's own interval is off.
  const { data: usage, isLoading } = useInferenceUsageQuery(
    buildUsageRequest(dateRanges.current, true),
    true,
    false
  );
  // Only the summary total is compared, so skip the per-day series.
  const { data: previousUsage } = useInferenceUsageQuery(
    buildUsageRequest(dateRanges.previous, false),
    true,
    false
  );

  const chartData = React.useMemo(
    () => toSpendChartPayload(usage, unit, profile?.timezone),
    [usage, unit, profile?.timezone]
  );

  const change =
    usage && previousUsage
      ? getSpendChange(
          getSpendSummaryTotal(usage),
          getSpendSummaryTotal(previousUsage)
        )
      : undefined;

  return (
    <Paper className={styles.spendCard}>
      <div className={styles.spendHeader}>
        <div className={styles.spendTitleGroup}>
          <Typography className={styles.spendTitle} component="h3">
            Spend
          </Typography>
          <Typography className={styles.spendSubtitle} component="span">
            (List price estimate)
          </Typography>
        </div>

        <SegmentedToggle
          onSelect={(value) => {
            setUnit(value as SpendUnit);
            storage.aiSpendUnit.set(value as SpendUnit);
          }}
          options={UNIT_OPTIONS}
          selectedValue={unit}
        />
      </div>

      <div className={styles.spendTotalRow}>
        <Typography className={styles.spendTotal} data-testid="spend-total">
          {usage ? formatSpendTotal(getSpendSummaryTotal(usage), unit) : '---'}
        </Typography>

        {change && (
          <Typography
            className={`${styles.spendChange} ${CHANGE_CLASS_NAMES[change.direction]}`}
            component="span"
            data-testid="spend-change"
          >
            {change.direction !== 'flat' && (
              <>
                <ArrowDownIcon
                  aria-hidden="true"
                  className={
                    change.direction === 'up'
                      ? `${styles.changeIcon} ${styles.changeIconUp}`
                      : styles.changeIcon
                  }
                />
                <span className={styles.srOnly}>
                  {change.direction === 'up' ? 'Up' : 'Down'}
                </span>
              </>
            )}
            {`${change.percent}% vs last 7 days`}
          </Typography>
        )}
      </div>

      <StackedBarChart
        barWidth={13}
        data={chartData}
        height={150}
        isLoading={isLoading}
        showLegend={false}
        stacked={false}
        tooltipTitle={unit === 'dollars' ? 'Spend' : 'Inference units'}
        valueFormatter={(value) => formatSpendValue(value, unit)}
      />
    </Paper>
  );
};
