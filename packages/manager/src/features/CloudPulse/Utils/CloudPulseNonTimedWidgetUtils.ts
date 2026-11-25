import { Chart } from '@akamai/cds-tokens';

import { getLabelName } from './CloudPulseWidgetUtils';
import {
  convertValueToUnit,
  generateCurrentUnit,
  generateUnitByBaseUnit,
  multiplier,
} from './unitConversion';
import { humanizeLargeData } from './utils';

import type { LabelNameOptionsProps } from './CloudPulseWidgetUtils';
import type { CloudPulseMetricsResponse } from '@linode/api-v4';
import type {
  PieOrDonutChartData,
  PieOrDonutChartLegendRow,
} from 'src/components/PieOrDonutChart/types';

/**
 * Options for generating non-timed chart data and labels.
 */
export interface NonTimedChartDataOptions
  extends Pick<
    LabelNameOptionsProps,
    | 'groupBy'
    | 'label'
    | 'metricLabel'
    | 'models'
    | 'resources'
    | 'serviceType'
    | 'unit'
  > {
  /**
   * Aggregation applied to each series; defaults to sum.
   */
  aggregateFunction?: string;
  /**
   * Units whose values should use the human-readable formatter.
   */
  humanizableUnits?: string[];
  /**
   * Metric series to aggregate into chart slices.
   */
  metricsList?: CloudPulseMetricsResponse;
}

/**
 * Aggregated chart slices, legend statistics, and display formatting.
 */
interface NonTimedChartData {
  /**
   * Average, maximum, and last values for each series.
   */
  legendRows: PieOrDonutChartLegendRow[];
  /**
   * Aggregated values and labels for the chart slices.
   */
  slices: PieOrDonutChartData[];
  /**
   * Display unit shared by the slices and legend values.
   */
  unit: string;
  /**
   * Optional formatter for human-readable chart values.
   */
  valueFormatter?: (value: number) => string;
}

export const generateNonTimedChartData = ({
  aggregateFunction = 'sum',
  humanizableUnits,
  metricsList,
  ...labelOptions
}: NonTimedChartDataOptions): NonTimedChartData => {
  const results = metricsList?.data.result ?? [];
  const colors = Object.values(Chart.Categorical);
  const sourceMultiplier =
    multiplier[generateCurrentUnit(labelOptions.unit)] ?? 1;
  const aggregation = aggregateFunction.toLowerCase();
  const rawSlices = results.flatMap(({ metric, values }, index) => {
    const validValues = values.flatMap(([timestamp, sample]) => {
      const value = sample === null ? NaN : Number(sample);
      return Number.isFinite(value) ? [{ timestamp, value }] : [];
    });
    if (validValues.length === 0) {
      return [];
    }

    const calculations = {
      sum: 0,
      avg: 0,
      min: Infinity,
      max: -Infinity,
      last: 0,
    };

    for (const valueObj of validValues) {
      calculations.sum += valueObj.value;
      calculations.max = Math.max(calculations.max, valueObj.value);
      calculations.min = Math.min(calculations.min, valueObj.value);
      calculations.last = valueObj.value;
    }
    calculations.avg = calculations.sum / validValues.length;

    const { sum, avg, min, max, last } = calculations;
    let sliceValue = sum;
    switch (aggregation) {
      case 'avg':
        sliceValue = avg;
        break;
      case 'max':
        sliceValue = max;
        break;
      case 'min':
        sliceValue = min;
        break;
    }
    const value = sliceValue * sourceMultiplier;
    if (!Number.isFinite(value) || value === 0) {
      return [];
    }
    const name =
      getLabelName({ ...labelOptions, hideMetricName: true, metric }) ||
      metric.metric_name ||
      labelOptions.label;
    return [
      {
        color:
          name === 'Others'
            ? Chart.Neutral
            : colors[index % colors.length].Primary,
        last: last * sourceMultiplier,
        max: max * sourceMultiplier,
        name,
        avg: avg * sourceMultiplier,
        value,
      },
    ];
  });
  const maxValue = rawSlices.reduce(
    (max, { value }) => Math.max(max, Math.abs(value)),
    0
  );
  const unit = generateUnitByBaseUnit(maxValue, labelOptions.unit);
  const isHumanizableUnit = humanizableUnits?.some(
    (unit) => unit.toLowerCase() === labelOptions.unit.toLowerCase()
  );

  return {
    legendRows: rawSlices.map((slice) => ({
      color: slice.color,
      last: convertValueToUnit(slice.last, unit),
      max: convertValueToUnit(slice.max, unit),
      name: slice.name,
      avg: convertValueToUnit(slice.avg, unit),
    })),
    slices: rawSlices.map(({ color, name, value }) => ({
      color,
      name,
      value: convertValueToUnit(value, unit),
    })),
    unit,
    valueFormatter: isHumanizableUnit ? humanizeLargeData : undefined,
  };
};
