import { DateTimeRangePicker } from '@linode/ui';

import { cloudPulseMetricsResponseFactory } from 'src/factories';

import {
  calculateAggregatedValue,
  getMetricResponseAggregateValue,
  getPercentageChange,
  getPreviousDuration,
  getSingleCellDisplayValue,
  getWidgetPeriodLabel,
  isHumanizableUnit,
} from './CloudPulseSingleCellUtils';
import {
  formatDateTime,
  formatTimestamp,
} from './csv/CloudPulseWidgetCSVUtils';

import type { DateTimeWithPreset } from '@linode/api-v4';
import type { ChartData } from 'src/components/SingleKpiChart';

vi.mock('./csv/CloudPulseWidgetCSVUtils', () => ({
  formatDateTime: vi.fn((date: string) => `formatted-date-${date}`),
  formatTimestamp: vi.fn((ts: number) => `formatted-ts-${ts}`),
}));

describe('calculateAggregatedValue', () => {
  it('returns 0 when data is undefined or empty', () => {
    expect(calculateAggregatedValue(undefined)).toBe(0);
    expect(calculateAggregatedValue([])).toBe(0);
  });

  it('calculates average correctly', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 10 },
      { timestamp: 200, value: 20 },
      { timestamp: 300, value: 30 },
    ];
    expect(calculateAggregatedValue(data, 'avg')).toBe(20);
  });

  it('excludes null values from the average while retaining zero values', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 0 },
      { timestamp: 200, value: null },
      { timestamp: 300, value: 20 },
    ];
    expect(calculateAggregatedValue(data, 'avg')).toBe(10);
    expect(data).toHaveLength(3);
  });

  it('returns 0 for an average when all values are null', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: null },
      { timestamp: 200, value: null },
    ];
    expect(calculateAggregatedValue(data, 'avg')).toBe(0);
  });

  it('counts valid values including zero and excludes null values', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 0 },
      { timestamp: 200, value: null },
      { timestamp: 300, value: 20 },
    ];
    expect(calculateAggregatedValue(data, 'count')).toBe(2);
  });

  it('returns 0 for a count when all values are null', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: null },
      { timestamp: 200, value: null },
    ];
    expect(calculateAggregatedValue(data, 'count')).toBe(0);
  });

  it('calculates maximum value correctly', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 10 },
      { timestamp: 200, value: 50 },
      { timestamp: 300, value: 20 },
    ];
    expect(calculateAggregatedValue(data, 'max')).toBe(50);
  });

  it('calculates minimum value correctly', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 10 },
      { timestamp: 200, value: 5 },
      { timestamp: 300, value: 20 },
    ];
    expect(calculateAggregatedValue(data, 'min')).toBe(5);
  });

  it('calculates sum correctly by default or when sum is specified', () => {
    const data: ChartData[] = [
      { timestamp: 100, value: 10 },
      { timestamp: 200, value: 20 },
    ];
    expect(calculateAggregatedValue(data, 'sum')).toBe(30);
    expect(calculateAggregatedValue(data)).toBe(30);
    expect(calculateAggregatedValue(data, undefined)).toBe(30);
  });
});

describe('getMetricResponseAggregateValue', () => {
  const data: ChartData[] = [
    { timestamp: 100, value: 10 },
    { timestamp: 200, value: 20 },
  ];

  it('calculates the value from chart data when response aggregations are absent', () => {
    const metricsResponse = cloudPulseMetricsResponseFactory.build({
      data: {
        result: [],
        result_type: 'matrix',
      },
    });

    expect(
      getMetricResponseAggregateValue({
        aggFunction: 'sum',
        metricName: 'sum_cpu',
        data,
        metricsResponse,
      })
    ).toBe(30);
  });

  it('uses the matching response aggregation when it is available', () => {
    const metricsResponse = cloudPulseMetricsResponseFactory.build({
      data: {
        aggregations: [
          {
            metric: 'sum_cpu',
            stats: { avg: 0, last: 0, max: 0, min: 0, sum: 75 },
          },
          {
            metric: 'sum_memory',
            stats: { avg: 0, last: 0, max: 0, min: 0, sum: 120 },
          },
        ],
        result: [],
        result_type: 'matrix',
      },
    });

    expect(
      getMetricResponseAggregateValue({
        aggFunction: 'sum',
        metricName: 'sum_cpu',
        data,
        metricsResponse,
      })
    ).toBe(75);
  });

  it('calculates the value from chart data when metricsResponse is undefined', () => {
    expect(
      getMetricResponseAggregateValue({
        aggFunction: 'sum',
        metricName: 'sum_cpu',
        data,
      })
    ).toBe(30);
  });
});

describe('getPercentageChange', () => {
  it('returns signed percentage changes', () => {
    expect(getPercentageChange(10, 100)).toBe(10);
    expect(getPercentageChange(-5, 100)).toBe(-5);
  });

  it('uses 100 percent when the previous value is zero', () => {
    expect(getPercentageChange(10, 0)).toBe(100);
    expect(getPercentageChange(0, 0)).toBe(0);
  });

  it('omits percentage change when either value is unavailable', () => {
    expect(getPercentageChange(undefined, 100)).toBeUndefined();
    expect(getPercentageChange(10, undefined)).toBeUndefined();
  });
});

describe('getPreviousDuration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shifts a seven-day range to the immediately preceding seven days', () => {
    vi.setSystemTime(new Date('2026-10-08T00:00:00.000Z'));

    expect(
      getPreviousDuration({
        end: '2026-09-07T00:00:00.000Z',
        preset: DateTimeRangePicker.PRESET_LABELS.LAST_7_DAYS,
        start: '2026-08-31T00:00:00.000Z',
        timeZone: 'UTC',
      })
    ).toEqual({
      end: '2026-10-01T00:00:00Z',
      start: '2026-09-24T00:00:00Z',
      timeZone: 'UTC',
    });
  });

  it('uses the current time for relative presets instead of supplied dates', () => {
    vi.setSystemTime(new Date('2026-10-08T12:00:00.789Z'));

    expect(
      getPreviousDuration({
        end: '2026-09-01T00:00:00.000Z',
        preset: DateTimeRangePicker.PRESET_LABELS.LAST_7_DAYS,
        start: '2026-08-25T00:00:00.000Z',
        timeZone: 'UTC',
      })
    ).toEqual({
      end: '2026-10-01T12:00:00Z',
      start: '2026-09-24T12:00:00Z',
      timeZone: 'UTC',
    });
  });

  it('shifts a custom range by its exact elapsed duration', () => {
    expect(
      getPreviousDuration({
        end: '2026-10-07T12:00:00.000Z',
        preset: 'Reset',
        start: '2026-10-01T12:00:00.000Z',
        timeZone: 'UTC',
      })
    ).toEqual({
      end: '2026-10-01T12:00:00Z',
      start: '2026-09-25T12:00:00Z',
      timeZone: 'UTC',
    });
  });

  it('returns undefined for an invalid or empty range', () => {
    expect(
      getPreviousDuration({
        end: '2026-10-01T00:00:00.000Z',
        start: '2026-10-01T00:00:00.000Z',
      })
    ).toBeUndefined();
  });
});

describe('single-cell display scaling', () => {
  it('scales the unit based on the aggregated value', () => {
    expect(getSingleCellDisplayValue(1200, 'B')).toEqual({
      unit: 'KB',
      value: 1.17,
    });
  });

  it('normalizes values from the configured unit before selecting a display unit', () => {
    expect(getSingleCellDisplayValue(2048, 'MB')).toEqual({
      unit: 'GB',
      value: 2,
    });
  });

  it('keeps zero in the configured unit when the base unit is milliseconds', () => {
    expect(getSingleCellDisplayValue(0, 'ms')).toEqual({
      unit: 'ms',
      value: 0,
    });
  });

  it('matches humanizable units case-sensitively', () => {
    expect(isHumanizableUnit(['Count'], 'Count')).toBe(true);
    expect(isHumanizableUnit(['Count'], 'count')).toBe(false);
    expect(isHumanizableUnit([], 'Count')).toBe(false);
  });
});

describe('getWidgetPeriodLabel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns preset name when preset is not "Reset"', () => {
    const duration: DateTimeWithPreset = {
      preset: 'Last 24 Hours',
      timeZone: 'UTC',
      start: '2026-08-26T10:00:00Z',
      end: '2026-08-27T10:00:00Z',
    };
    expect(getWidgetPeriodLabel(duration, [])).toBe('Last 24 Hours');
  });

  it('returns "Custom" if preset is undefined and not "Reset"', () => {
    const duration = {
      timeZone: 'UTC',
    } as DateTimeWithPreset;
    expect(getWidgetPeriodLabel(duration, [])).toBe('Custom');
  });

  it('formats timestamps using first and last item when preset is "Reset" and data is present', () => {
    const duration: DateTimeWithPreset = {
      preset: 'Reset',
      timeZone: 'America/New_York',
      start: '2026-08-26T10:00:00Z',
      end: '2026-08-27T10:00:00Z',
    };
    const data: ChartData[] = [
      { timestamp: 100, value: 10 },
      { timestamp: 200, value: 20 },
      { timestamp: 300, value: 30 },
    ];

    const label = getWidgetPeriodLabel(duration, data);

    expect(formatTimestamp).toHaveBeenNthCalledWith(
      1,
      100000,
      'America/New_York',
      false
    );
    expect(formatTimestamp).toHaveBeenNthCalledWith(
      2,
      300000,
      'America/New_York',
      false
    );
    expect(label).toBe('formatted-ts-100000 - formatted-ts-300000');
  });

  it('formats start and end dates when preset is "Reset" but data is empty', () => {
    const duration: DateTimeWithPreset = {
      end: '2026-08-27T10:00:00Z',
      preset: 'Reset',
      start: '2026-08-27T00:00:00Z',
      timeZone: 'UTC',
    };

    const label = getWidgetPeriodLabel(duration, []);

    expect(formatDateTime).toHaveBeenNthCalledWith(
      1,
      '2026-08-27T00:00:00Z',
      'UTC',
      false,
      false
    );
    expect(formatDateTime).toHaveBeenNthCalledWith(
      2,
      '2026-08-27T10:00:00Z',
      'UTC',
      false,
      false
    );
    expect(label).toBe(
      'formatted-date-2026-08-27T00:00:00Z - formatted-date-2026-08-27T10:00:00Z'
    );
  });
});
