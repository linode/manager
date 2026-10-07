import {
  convertValueToUnit,
  generateUnitByBaseUnit,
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

/**
 * @param data The chart data for which the unit and value need to be calculated
 * @param value The aggregated value based on data
 * @param baseUnit The base unit from dashboards api data
 */
export const getSingleCellDisplayValue = (
  data: ChartData[],
  value: number,
  baseUnit: string
): { unit: string; value: number } => {
  let hasValidValues = false;
  let maxValue = Number.isFinite(value) ? Math.abs(value) : 0;

  for (const point of data) {
    if (Number.isFinite(point.value)) {
      hasValidValues = true;
      maxValue = Math.max(maxValue, Math.abs(point.value!));
    }
  }

  if (!hasValidValues) {
    return { unit: baseUnit, value: convertValueToUnit(value, baseUnit) };
  }

  const unit = generateUnitByBaseUnit(maxValue, baseUnit);

  return { unit, value: convertValueToUnit(value, unit) };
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
