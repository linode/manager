import type { ChartPayload } from '../UsageSection/chartUtils';
import type { InferenceUsage } from '@linode/api-v4';

export type SpendUnit = 'dollars' | 'iu';

export const SPEND_SERIES_ID = 'spend';

/** Raw inference units returned by the API are divided by these to get each unit. */
export const SPEND_UNIT_DIVISORS: Record<SpendUnit, number> = {
  dollars: 1_000_000,
  iu: 10_000,
};

const currencyFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  style: 'currency',
});

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const SCALE_SUFFIXES = [
  { factor: 1, suffix: '' },
  { factor: 1e3, suffix: 'K' },
  { factor: 1e6, suffix: 'M' },
  { factor: 1e9, suffix: 'B' },
  { factor: 1e12, suffix: 'T' },
];

const toApiDate = (date: Date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

const startOfCurrentPeriod = (now: Date) => {
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - 6);
  start.setUTCHours(0, 0, 0, 0);
  return start;
};

/** Start of the day six days ago through now, i.e. seven daily buckets. */
export const getLastSevenDaysRange = (now = new Date()) => ({
  end_date: toApiDate(now),
  start_date: toApiDate(startOfCurrentPeriod(now)),
});

/**
 * `getLastSevenDaysRange` shifted back exactly one week, so both ranges have
 * the same length and cover the same times of day, and totals compare fairly.
 */
export const getPreviousSevenDaysRange = (now = new Date()) => {
  const start = startOfCurrentPeriod(now);
  start.setUTCDate(start.getUTCDate() - 7);
  const end = new Date(now);
  end.setUTCDate(end.getUTCDate() - 7);

  return { end_date: toApiDate(end), start_date: toApiDate(start) };
};

export interface SpendChange {
  direction: 'down' | 'flat' | 'up';
  /** Whole-number magnitude of the change, in percent. */
  percent: number;
}

/**
 * Percent change of the current period's total versus the previous one. The
 * ratio is the same in every unit, so raw inference units can be passed in.
 * Returns undefined when there is no previous spend to compare against.
 */
export const getSpendChange = (
  currentTotal: number,
  previousTotal: number
): SpendChange | undefined => {
  if (previousTotal <= 0) {
    return undefined;
  }

  const delta = (currentTotal - previousTotal) / previousTotal;
  const percent = Math.round(Math.abs(delta) * 100);

  if (percent === 0) {
    return { direction: 'flat', percent };
  }

  return { direction: delta > 0 ? 'up' : 'down', percent };
};

const formatBucketLabel = (bucket: string, timeZone?: string) =>
  new Date(bucket).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    timeZone,
  });

/**
 * Raw inference-unit total from a usage summary. Responses that echo
 * `resource_metric` use the new `total` field; legacy responses use
 * `total_tokens`. Only one is ever present.
 */
export const getSpendSummaryTotal = (
  usage: InferenceUsage | undefined
): number => {
  const summary = usage?.summary;
  if (!summary) {
    return 0;
  }
  const useResourceMetrics =
    summary.resource_metric !== null && summary.resource_metric !== undefined;
  return (useResourceMetrics ? summary.total : summary.total_tokens) ?? 0;
};

/**
 * Sums every group's usage per day into a single series, converted to the
 * selected unit. The API returns inference units in the `*_tokens` fields when
 * `resource_metric` is `inference unit`.
 */
export const toSpendChartPayload = (
  usage: InferenceUsage | undefined,
  unit: SpendUnit,
  timeZone?: string
): ChartPayload => {
  const timeSeries = usage?.time_series ?? [];

  if (timeSeries.length === 0) {
    return { series: [] };
  }

  const useResourceMetrics =
    usage?.summary?.resource_metric !== null &&
    usage?.summary?.resource_metric !== undefined;

  const totalsByBucket = new Map<string, number>();
  for (const entry of timeSeries) {
    const value = useResourceMetrics
      ? (entry.total ?? 0)
      : (entry.total_tokens ?? 0);
    totalsByBucket.set(
      entry.bucket,
      (totalsByBucket.get(entry.bucket) ?? 0) + value
    );
  }

  const divisor = SPEND_UNIT_DIVISORS[unit];
  const values = Array.from(totalsByBucket.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([bucket, total]) => ({
      time: formatBucketLabel(bucket, timeZone),
      value: total / divisor,
    }));

  return {
    series: [
      {
        id: SPEND_SERIES_ID,
        label: unit === 'dollars' ? 'Spend' : 'Inference units',
        values,
      },
    ],
  };
};

/** Headline total for the selected unit, from a raw inference unit amount. */
export const formatSpendTotal = (rawTotal: number, unit: SpendUnit) => {
  const value = rawTotal / SPEND_UNIT_DIVISORS[unit];

  return unit === 'dollars'
    ? currencyFormatter.format(value)
    : `${integerFormatter.format(value)} IUs`;
};

/**
 * Axis and tooltip value, already in the selected unit. Always one digit before
 * and two after the decimal point, using the smallest of none/K/M/B/T that fits
 * (e.g. 2.00K, 0.20M), so values from 10K up read as 0.01M and above.
 */
export const formatSpendValue = (value: number, unit: SpendUnit) => {
  const scale =
    SCALE_SUFFIXES.find(
      ({ factor }) => Number((value / factor).toFixed(2)) < 10
    ) ?? SCALE_SUFFIXES[SCALE_SUFFIXES.length - 1];
  const formatted = `${(value / scale.factor).toFixed(2)}${scale.suffix}`;

  return unit === 'dollars' ? `$${formatted}` : formatted;
};
