import {
  formatSpendTotal,
  formatSpendValue,
  getLastSevenDaysRange,
  getPreviousSevenDaysRange,
  getSpendChange,
  toSpendChartPayload,
} from './spendUtils';

import type { InferenceUsage } from '@linode/api-v4';

const buildUsage = (
  timeSeries: Array<{ bucket: string; group_id: string; total_tokens: number }>
): InferenceUsage => ({
  breakdown: [],
  summary: {
    avg_latency_ms: 0,
    failed_requests: 0,
    input_tokens: 0,
    output_tokens: 0,
    successful_requests: 0,
    total_requests: 0,
    total_tokens: 0,
  },
  time_series: timeSeries.map((entry) => ({
    ...entry,
    group_label: entry.group_id,
    input_tokens: 0,
    output_tokens: 0,
    request_count: 0,
  })),
});

describe('toSpendChartPayload', () => {
  const usage = buildUsage([
    { bucket: '2026-08-02T00:00:00Z', group_id: 'a', total_tokens: 4_000_000 },
    { bucket: '2026-08-01T00:00:00Z', group_id: 'a', total_tokens: 2_000_000 },
    { bucket: '2026-08-01T00:00:00Z', group_id: 'b', total_tokens: 1_000_000 },
  ]);

  it('returns no series when there is no time series data', () => {
    expect(toSpendChartPayload(undefined, 'dollars', 'UTC')).toEqual({
      series: [],
    });
    expect(toSpendChartPayload(buildUsage([]), 'iu', 'UTC')).toEqual({
      series: [],
    });
  });

  it('sums groups per day in chronological order, divided by 1,000,000 for dollars', () => {
    const [series] = toSpendChartPayload(usage, 'dollars', 'UTC').series;

    expect(series.values).toEqual([
      { time: 'Aug 01', value: 3 },
      { time: 'Aug 02', value: 4 },
    ]);
  });

  it('divides by 10,000 for IUs', () => {
    const [series] = toSpendChartPayload(usage, 'iu', 'UTC').series;

    expect(series.values.map((point) => point.value)).toEqual([300, 400]);
  });
});

describe('formatSpendTotal', () => {
  it('formats dollars from raw units', () => {
    expect(formatSpendTotal(1_183_000_000, 'dollars')).toBe('$1,183');
  });

  it('formats IUs from raw units', () => {
    expect(formatSpendTotal(1_183_000_000, 'iu')).toBe('118,300 IUs');
  });
});

describe('formatSpendValue', () => {
  it('always shows one digit before and two after the decimal point', () => {
    expect(formatSpendValue(0, 'iu')).toBe('0.00');
    expect(formatSpendValue(4.5, 'iu')).toBe('4.50');
    expect(formatSpendValue(2_000, 'iu')).toBe('2.00K');
    expect(formatSpendValue(1_234, 'iu')).toBe('1.23K');
    expect(formatSpendValue(200_000, 'iu')).toBe('0.20M');
    expect(formatSpendValue(456_000, 'iu')).toBe('0.46M');
    expect(formatSpendValue(3_000_000, 'iu')).toBe('3.00M');
  });

  it('moves to the next suffix when rounding would reach 10', () => {
    expect(formatSpendValue(9_999, 'iu')).toBe('0.01M');
    expect(formatSpendValue(9.999, 'iu')).toBe('0.01K');
  });

  it('prefixes dollars', () => {
    expect(formatSpendValue(1_500, 'dollars')).toBe('$1.50K');
    expect(formatSpendValue(0.4, 'dollars')).toBe('$0.40');
  });
});

describe('getLastSevenDaysRange', () => {
  it('spans from the start of the day six days ago to now, without milliseconds', () => {
    expect(getLastSevenDaysRange(new Date('2026-08-04T15:30:45.123Z'))).toEqual(
      {
        end_date: '2026-08-04T15:30:45Z',
        start_date: '2026-07-29T00:00:00Z',
      }
    );
  });
});

describe('getPreviousSevenDaysRange', () => {
  it('is the current range shifted back exactly one week', () => {
    const now = new Date('2026-08-04T15:30:45.123Z');

    expect(getPreviousSevenDaysRange(now)).toEqual({
      end_date: '2026-07-28T15:30:45Z',
      start_date: '2026-07-22T00:00:00Z',
    });
  });

  it.each([
    '2026-08-04T00:00:00.000Z',
    '2026-08-04T12:00:00.000Z',
    '2026-08-04T23:59:59.000Z',
  ])('has the same length as the current range at %s', (iso) => {
    const now = new Date(iso);
    const length = (range: { end_date: string; start_date: string }) =>
      Date.parse(range.end_date) - Date.parse(range.start_date);

    expect(length(getPreviousSevenDaysRange(now))).toBe(
      length(getLastSevenDaysRange(now))
    );
  });
});

describe('getSpendChange', () => {
  it('reports a decrease', () => {
    expect(getSpendChange(960, 1000)).toEqual({
      direction: 'down',
      percent: 4,
    });
  });

  it('reports an increase', () => {
    expect(getSpendChange(1250, 1000)).toEqual({
      direction: 'up',
      percent: 25,
    });
  });

  it('reports flat when the change rounds to 0%', () => {
    expect(getSpendChange(1001, 1000)).toEqual({
      direction: 'flat',
      percent: 0,
    });
  });

  it('returns undefined without previous spend', () => {
    expect(getSpendChange(500, 0)).toBeUndefined();
  });
});
