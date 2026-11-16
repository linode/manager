import { DateTimeRangePicker } from '@linode/ui';
import { DateTime } from 'luxon';

import { PRESET_TO_DURATION_MAP } from '../Utils/constants';
import {
  convertValueToUnit,
  generateCurrentUnit,
  generateUnitByBaseUnit,
  multiplier,
} from '../Utils/unitConversion';
import { convertStringToCamelCasesWithSpaces } from '../Utils/utils';
import {
  formatDateTime,
  formatTimestamp,
} from './csv/CloudPulseWidgetCSVUtils';

import type {
  CloudPulseMetricsResponse,
  DateTimeWithPreset,
  MetricAggregationType,
} from '@linode/api-v4';
import type { ChartData } from 'src/components/SingleKpiChart';

export interface GetMetricResponseAggregateValueOptions {
  /**
   * The aggregation function to apply (e.g., 'avg', 'max', 'min', 'sum', 'count').
   */
  aggFunction: MetricAggregationType;
  /**
   * The chart data to aggregate.
   */
  data: ChartData[];
  /**
   * The name of the metric for which the aggregation is being calculated.
   */
  metricName: string;
  /**
   * The metrics response object containing precomputed aggregations.
   */
  metricsResponse?: CloudPulseMetricsResponse;
}

const toAbsoluteTimeString = (dateTime: DateTime): string =>
  dateTime.toUTC().toFormat("yyyy-MM-dd'T'HH:mm:ss'Z'");

/**
 * @param duration The current duration for which the data is shown
 */
export const getPreviousDuration = (
  duration: DateTimeWithPreset
): DateTimeWithPreset | undefined => {
  const now = DateTime.now();
  const timeZone = duration.timeZone ?? now.zoneName;

  if (duration.preset === DateTimeRangePicker.PRESET_LABELS.RESET) {
    const start = DateTime.fromISO(duration.start, { setZone: true });
    const end = DateTime.fromISO(duration.end, { setZone: true });
    const durationMilliseconds = end.diff(start).milliseconds;

    if (!start.isValid || !end.isValid || durationMilliseconds <= 0) {
      return undefined;
    }

    return {
      end: toAbsoluteTimeString(start),
      start: toAbsoluteTimeString(
        start.minus({ milliseconds: durationMilliseconds })
      ),
      timeZone: duration.timeZone,
    };
  }

  const presetDuration = duration.preset
    ? PRESET_TO_DURATION_MAP[duration.preset]
    : undefined;

  if (presetDuration) {
    const currentStart = now.setZone(timeZone).minus(presetDuration);
    return {
      end: toAbsoluteTimeString(currentStart),
      start: toAbsoluteTimeString(currentStart.minus(presetDuration)),
      timeZone,
    };
  }

  if (duration.preset === DateTimeRangePicker.PRESET_LABELS.LAST_MONTH) {
    const currentMonthStart = now
      .setZone(timeZone)
      .minus({ months: 1 })
      .startOf('month');
    return {
      end: toAbsoluteTimeString(currentMonthStart.minus({ milliseconds: 1 })),
      start: toAbsoluteTimeString(
        currentMonthStart.minus({ months: 1 }).startOf('month')
      ),
      timeZone,
    };
  }

  if (duration.preset === DateTimeRangePicker.PRESET_LABELS.THIS_MONTH) {
    const currentMonthStart = now.setZone(timeZone).startOf('month');
    const currentRangeDuration = now.diff(currentMonthStart).milliseconds;
    const previousEnd = currentMonthStart;
    return {
      end: toAbsoluteTimeString(previousEnd),
      start: toAbsoluteTimeString(
        previousEnd.minus({ milliseconds: currentRangeDuration })
      ),
      timeZone,
    };
  }

  return undefined;
};

/**
 * @param value The aggregated value used to select the display unit
 * @param baseUnit The unit of the value from dashboards API data
 */
export const getSingleCellDisplayValue = (
  value: number,
  baseUnit: string
): { unit: string; value: number } => {
  const baseValue = value * (multiplier[generateCurrentUnit(baseUnit)] ?? 1);
  const unit = generateUnitByBaseUnit(Math.abs(baseValue), baseUnit);

  return { unit, value: convertValueToUnit(baseValue, unit) };
};

/**
 * Checks if the given unit is humanizable.
 * @param humanizableUnits - Array of units that can be humanized.
 * @param unit - The unit to check.
 */
export const isHumanizableUnit = (
  humanizableUnits: string[],
  unit: string
): boolean => humanizableUnits.includes(unit);

/**
 * Calculates aggregated values based on the provided aggregate function.
 * @param data - The chart data to aggregate.
 * @param aggFunction - The aggregation function to apply (e.g., 'avg', 'max', 'min', 'sum').
 */
export const calculateAggregatedValue = (
  data: ChartData[] | undefined,
  aggFunction?: MetricAggregationType
): number => {
  if (!data || data.length === 0) {
    return 0;
  }

  const fn = aggFunction?.toLowerCase();

  switch (fn) {
    case 'avg': {
      const validData = data.filter(
        (point) => point.value !== null && point.value !== undefined
      ); // considering only valid data points, like how we do for legend row calculations
      if (validData.length === 0) {
        return 0;
      }
      const sum = validData.reduce((acc, curr) => acc + (curr.value ?? 0), 0);
      return sum / validData.length;
    }

    case 'count': {
      return data.filter(
        (point) => point.value !== null && point.value !== undefined
      ).length; // counting only valid data points, like how we do for legend row calculations
    }

    case 'max': {
      return data.reduce((max, curr) => {
        const val = curr.value ?? -Infinity;
        return val > max ? val : max;
      }, -Infinity);
    }

    case 'min': {
      return data.reduce((min, curr) => {
        const val = curr.value ?? Infinity;
        return val < min ? val : min;
      }, Infinity);
    }

    case 'sum':
    default:
      return data.reduce((acc, curr) => acc + (curr.value ?? 0), 0);
  }
};

export const getMetricResponseAggregateValue = ({
  aggFunction,
  data,
  metricName,
  metricsResponse,
}: GetMetricResponseAggregateValueOptions): number => {
  if (aggFunction !== 'count' && metricsResponse !== undefined) {
    const matchingAggregation = metricsResponse.data.aggregations?.find(
      (aggregation) => aggregation.metric === metricName
    );
    const responseValue = matchingAggregation?.stats[aggFunction];

    if (responseValue !== undefined) {
      return responseValue;
    }
  }

  return calculateAggregatedValue(data, aggFunction);
};

/**
 * @param currentValueDelta The current aggregated value
 * @param previousValue The previous aggregated value
 */
export const getPercentageChange = (
  currentValueDelta: number | undefined,
  previousValue: number | undefined
): number | undefined => {
  if (currentValueDelta === undefined || previousValue === undefined) {
    return undefined;
  }

  if (previousValue === 0) {
    return currentValueDelta === 0 ? 0 : currentValueDelta > 0 ? 100 : -100;
  }

  return (currentValueDelta / Math.abs(previousValue)) * 100;
};

/**
 * Formats period display label according to duration presets and data bounds.
 * @param duration - The duration object containing preset and time range information.
 * @param data - The chart data to determine the start and end timestamps.
 */
export const getWidgetPeriodLabel = (
  duration: DateTimeWithPreset,
  data: ChartData[]
): string => {
  if (duration.preset !== 'Reset') {
    return convertStringToCamelCasesWithSpaces(duration.preset ?? 'Custom');
  }

  if (data && data.length > 0) {
    const startFormatted = formatTimestamp(
      data[0].timestamp * 1000,
      duration.timeZone,
      false
    );
    const endFormatted = formatTimestamp(
      data[data.length - 1].timestamp * 1000,
      duration.timeZone,
      false
    );
    return `${startFormatted} - ${endFormatted}`;
  }

  return `${formatDateTime(duration.start, duration.timeZone, false, false)} - ${formatDateTime(duration.end, duration.timeZone, false, false)}`;
};

export const isCloudPulseMetricsResponse = (
  response: unknown
): response is CloudPulseMetricsResponse => {
  return (
    typeof response === 'object' &&
    response !== null &&
    'status' in response &&
    typeof response.status === 'string' &&
    'isPartial' in response &&
    typeof response.isPartial === 'boolean' &&
    'data' in response &&
    typeof response.data === 'object' &&
    response.data !== null &&
    'result' in response.data &&
    Array.isArray(response.data.result)
  );
};
