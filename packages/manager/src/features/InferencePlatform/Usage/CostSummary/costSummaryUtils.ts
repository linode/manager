import { SPEND_UNIT_DIVISORS } from 'src/features/InferencePlatform/Dashboard/QuotaSpendSection/spendUtils';

import type { InferenceUsage } from '@linode/api-v4';

export interface CostSummaryTotals {
  cached: number;
  input: number;
  output: number;
  total: number;
}

export interface CostSummary {
  /** Sorted bucket timestamps, aligned with the `iuSeries` arrays */
  buckets: string[];
  /** Raw inference units per bucket, oldest first */
  iuSeries: Record<keyof CostSummaryTotals, number[]>;
  /** Raw inference units */
  iuTotals: CostSummaryTotals;
  tokenTotals: CostSummaryTotals;
}

const keepSelected = (
  usage: InferenceUsage | undefined,
  selectedIds: string[]
) =>
  (usage?.time_series ?? []).filter(
    (entry) => selectedIds.length === 0 || selectedIds.includes(entry.group_id)
  );

/** Usage restricted to the selected group ids; an empty selection keeps everything. */
export const filterUsageToGroups = (
  usage: InferenceUsage | undefined,
  selectedIds: string[]
): InferenceUsage | undefined =>
  !usage || selectedIds.length === 0
    ? usage
    : {
        ...usage,
        time_series: usage.time_series.filter((entry) =>
          selectedIds.includes(entry.group_id)
        ),
      };

/**
 * Whether a usage response's values should be read from the new
 * `input`/`output`/`total` fields (`summary.resource_metric` is set) rather
 * than the legacy `input_tokens`/`output_tokens`/`total_tokens` fields
 * (`resource_metric` is `null`/absent).
 */
export const usesResourceMetrics = (
  usage: InferenceUsage | undefined
): boolean =>
  usage?.summary?.resource_metric !== null &&
  usage?.summary?.resource_metric !== undefined;

/**
 * Whether a usage response can report `cached` at all. The legacy `*_tokens`
 * format predates `cached` entirely, so when `usage` doesn't use the new
 * `resource_metric` fields, `cached` isn't just zero - it's structurally
 * absent and should be rendered as "not available" rather than `0`.
 */
export const hasCachedData = (usage: InferenceUsage | undefined): boolean =>
  usesResourceMetrics(usage);

/** Reads a single category's value from an entry, honoring `resource_metric`. */
const getCategoryValue = (
  entry: InferenceUsage['time_series'][number],
  useResourceMetrics: boolean,
  category: keyof CostSummaryTotals
): number => {
  if (useResourceMetrics) {
    return entry[category] ?? 0;
  }
  // The legacy `*_tokens` format predates `cached` entirely - there is no
  // `cached_tokens` field, so legacy responses always report 0 cached.
  if (category === 'cached') {
    return 0;
  }
  return entry[`${category}_tokens`] ?? 0;
};

const EMPTY_TOTALS: CostSummaryTotals = {
  cached: 0,
  input: 0,
  output: 0,
  total: 0,
};

const sumTotals = (
  usage: InferenceUsage | undefined,
  entries: InferenceUsage['time_series']
): CostSummaryTotals => {
  const useResourceMetrics = usesResourceMetrics(usage);
  return entries.reduce(
    (totals, entry) => ({
      cached:
        totals.cached + getCategoryValue(entry, useResourceMetrics, 'cached'),
      input:
        totals.input + getCategoryValue(entry, useResourceMetrics, 'input'),
      output:
        totals.output + getCategoryValue(entry, useResourceMetrics, 'output'),
      total:
        totals.total + getCategoryValue(entry, useResourceMetrics, 'total'),
    }),
    { ...EMPTY_TOTALS }
  );
};

/**
 * Totals and per-bucket series for the selected groups. `iuUsage` must be
 * requested with `resource_metric: 'inference unit'`, so its `*_tokens`
 * fields hold raw inference units.
 */
export const summarizeCost = (
  iuUsage: InferenceUsage | undefined,
  tokenUsage: InferenceUsage | undefined,
  selectedIds: string[]
): CostSummary | undefined => {
  const iuEntries = keepSelected(iuUsage, selectedIds);
  if (iuEntries.length === 0) {
    return undefined;
  }

  const useResourceMetrics = usesResourceMetrics(iuUsage);
  const bucketTotals = new Map<string, CostSummaryTotals>();
  for (const entry of iuEntries) {
    const bucket = bucketTotals.get(entry.bucket) ?? { ...EMPTY_TOTALS };
    bucket.cached += getCategoryValue(entry, useResourceMetrics, 'cached');
    bucket.input += getCategoryValue(entry, useResourceMetrics, 'input');
    bucket.output += getCategoryValue(entry, useResourceMetrics, 'output');
    bucket.total += getCategoryValue(entry, useResourceMetrics, 'total');
    bucketTotals.set(entry.bucket, bucket);
  }
  const buckets = Array.from(bucketTotals.entries()).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  );

  return {
    buckets: buckets.map(([bucket]) => bucket),
    iuSeries: {
      cached: buckets.map(([, totals]) => totals.cached),
      input: buckets.map(([, totals]) => totals.input),
      output: buckets.map(([, totals]) => totals.output),
      total: buckets.map(([, totals]) => totals.total),
    },
    iuTotals: sumTotals(iuUsage, iuEntries),
    tokenTotals: sumTotals(tokenUsage, keepSelected(tokenUsage, selectedIds)),
  };
};

const integerFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const centsFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  style: 'currency',
});

const currencyFormatter = new Intl.NumberFormat('en-US', {
  currency: 'USD',
  maximumFractionDigits: 0,
  style: 'currency',
});

const tokenFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 3,
  notation: 'compact',
});

/** e.g. "118,300" */
export const formatIUs = (rawUnits: number) =>
  integerFormatter.format(rawUnits / SPEND_UNIT_DIVISORS.iu);

/** e.g. "≈ $1,183" */
export const formatListPrice = (rawUnits: number) =>
  `≈ ${currencyFormatter.format(rawUnits / SPEND_UNIT_DIVISORS.dollars)}`;

/** e.g. "5.13B" */
export const formatTokens = (tokens: number) => tokenFormatter.format(tokens);

/** e.g. "120 M" */
export const formatTableTokens = (tokens: number) =>
  formatTokens(tokens).replace(/([KMBT])$/, ' $1');

/** e.g. "$12.00" */
export const formatCost = (rawUnits: number) =>
  centsFormatter.format(rawUnits / SPEND_UNIT_DIVISORS.dollars);

export interface ModelCostRow {
  id: string;
  /** Raw inference units */
  ius: CostSummaryTotals;
  label: string;
  tokens: CostSummaryTotals;
}

const totalsByGroup = (usage: InferenceUsage | undefined) => {
  const useResourceMetrics = usesResourceMetrics(usage);
  const groups = new Map<
    string,
    { label: string; totals: CostSummaryTotals }
  >();
  for (const entry of usage?.time_series ?? []) {
    const group = groups.get(entry.group_id) ?? {
      label: entry.group_label,
      totals: { ...EMPTY_TOTALS },
    };
    group.totals.cached += getCategoryValue(
      entry,
      useResourceMetrics,
      'cached'
    );
    group.totals.input += getCategoryValue(entry, useResourceMetrics, 'input');
    group.totals.output += getCategoryValue(
      entry,
      useResourceMetrics,
      'output'
    );
    group.totals.total += getCategoryValue(entry, useResourceMetrics, 'total');
    groups.set(entry.group_id, group);
  }
  return groups;
};

/**
 * One row per model with tokens in the period, highest IU usage first. Both
 * usages must be grouped by model; `iuUsage` with `resource_metric: 'inference unit'`.
 */
export const getModelCostRows = (
  iuUsage: InferenceUsage | undefined,
  tokenUsage: InferenceUsage | undefined
): ModelCostRow[] => {
  const iusByModel = totalsByGroup(iuUsage);

  return Array.from(totalsByGroup(tokenUsage).entries())
    .filter(([, { totals }]) => totals.total > 0)
    .map(([id, { label, totals }]) => ({
      id,
      ius: iusByModel.get(id)?.totals ?? { ...EMPTY_TOTALS },
      label,
      tokens: totals,
    }))
    .sort((a, b) => b.ius.total - a.ius.total);
};

export interface TokenIuPoint {
  bucket: string;
  /** Raw inference units */
  ius: number;
  tokens: number;
}

const sumByBucket = (
  usage: InferenceUsage | undefined,
  category: keyof CostSummaryTotals
) => {
  const useResourceMetrics = usesResourceMetrics(usage);
  const totals = new Map<string, number>();
  for (const entry of usage?.time_series ?? []) {
    const value = getCategoryValue(entry, useResourceMetrics, category);
    totals.set(entry.bucket, (totals.get(entry.bucket) ?? 0) + value);
  }
  return totals;
};

/**
 * Tokens and raw inference units per bucket, summed over every group, oldest
 * first. `iuUsage` must use `resource_metric: 'inference unit'`.
 */
export const getTokenIuSeries = (
  iuUsage: InferenceUsage | undefined,
  tokenUsage: InferenceUsage | undefined,
  category: keyof CostSummaryTotals
): TokenIuPoint[] => {
  const tokensByBucket = sumByBucket(tokenUsage, category);
  const iusByBucket = sumByBucket(iuUsage, category);
  const buckets = new Set([...tokensByBucket.keys(), ...iusByBucket.keys()]);

  return Array.from(buckets)
    .sort()
    .map((bucket) => ({
      bucket,
      ius: iusByBucket.get(bucket) ?? 0,
      tokens: tokensByBucket.get(bucket) ?? 0,
    }));
};
