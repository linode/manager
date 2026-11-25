import { Chart } from '@akamai/cds-tokens';

import { generateNonTimedChartData } from './CloudPulseNonTimedWidgetUtils';

import type { NonTimedChartDataOptions } from './CloudPulseNonTimedWidgetUtils';
import type {
  CloudPulseMetricsList,
  CloudPulseMetricsResponse,
} from '@linode/api-v4';

const response = (
  result: CloudPulseMetricsList[]
): CloudPulseMetricsResponse => ({
  data: { result, result_type: 'matrix' },
  isPartial: false,
  stats: { series_fetched: result.length },
  status: 'success',
});

const options: NonTimedChartDataOptions = {
  label: 'Usage',
  models: [],
  resources: [],
  serviceType: 'linode',
  unit: 'Count',
};

describe('generateNonTimedChartData', () => {
  it('humanizes configured units case-insensitively without changing slice values', () => {
    const data = generateNonTimedChartData({
      ...options,
      humanizableUnits: ['count'],
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '600'],
            [2, '600'],
          ],
        },
      ]),
    });

    expect(data.slices[0].value).toBe(1200);
    expect(data.valueFormatter?.(data.slices[0].value)).toBe('1.2K');
    expect(data.valueFormatter?.(1500000)).toBe('1.5M');
  });

  it('does not humanize units that are not configured', () => {
    expect(generateNonTimedChartData(options).valueFormatter).toBeUndefined();
    expect(
      generateNonTimedChartData({
        ...options,
        humanizableUnits: ['Bytes'],
      }).valueFormatter
    ).toBeUndefined();
  });

  it('sums raw metric samples into named, colored slices', () => {
    const data = generateNonTimedChartData({
      ...options,
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '78'],
            [2, '100'],
            [3, '40'],
          ],
        },
        {
          metric: { metric_name: 'm2' },
          values: [
            [1, '90'],
            [2, '110'],
            [3, '55'],
          ],
        },
      ]),
    });

    expect(data.slices).toEqual([
      {
        color: Object.values(Chart.Categorical)[0].Primary,
        name: 'm1',
        value: 218,
      },
      {
        color: Object.values(Chart.Categorical)[1].Primary,
        name: 'm2',
        value: 255,
      },
    ]);
    expect(data.legendRows).toEqual([
      {
        color: Object.values(Chart.Categorical)[0].Primary,
        last: 40,
        max: 100,
        name: 'm1',
        avg: 72.67,
      },
      {
        color: Object.values(Chart.Categorical)[1].Primary,
        last: 55,
        max: 110,
        name: 'm2',
        avg: 85,
      },
    ]);
    expect(data.unit).toBe('Count');
  });

  it('skips null, non-numeric and non-finite samples', () => {
    const data = generateNonTimedChartData({
      ...options,
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, null],
            [2, 'NaN'],
            [3, 'Infinity'],
            [4, 'invalid'],
            [5, '10'],
          ],
        },
      ]),
    });

    expect(data.slices).toEqual([
      expect.objectContaining({ name: 'm1', value: 10 }),
    ]);
    expect(data.legendRows).toEqual([
      expect.objectContaining({ name: 'm1', avg: 10, last: 10, max: 10 }),
    ]);
  });

  it('scales units using aggregated totals, not individual samples', () => {
    const data = generateNonTimedChartData({
      ...options,
      unit: 'KB',
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '512'],
            [2, '512'],
          ],
        },
      ]),
    });

    expect(data.unit).toBe('MB');
    expect(data.slices[0].value).toBe(1);
    expect(data.legendRows[0]).toEqual(
      expect.objectContaining({ avg: 0.5, last: 0.5, max: 0.5 })
    );
  });

  it.each([
    ['avg', -3.67],
    ['sum', -11],
    ['min', -8],
    ['max', -1],
  ])('uses %s for negative samples', (aggregateFunction, value) => {
    const data = generateNonTimedChartData({
      ...options,
      aggregateFunction,
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '-1'],
            [2, '-2'],
            [3, '-8'],
          ],
        },
      ]),
    });

    expect(data.slices).toEqual([
      expect.objectContaining({ name: 'm1', value }),
    ]);
    expect(data.legendRows).toEqual([
      expect.objectContaining({ avg: -3.67, last: -8, max: -1, name: 'm1' }),
    ]);
  });

  it('includes negative samples when aggregating mixed-sign values', () => {
    const data = generateNonTimedChartData({
      ...options,
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '-10'],
            [2, '2'],
            [3, '3'],
          ],
        },
      ]),
    });

    expect(data.slices[0].value).toBe(-5);
    expect(data.legendRows[0]).toEqual(
      expect.objectContaining({ avg: -1.67, last: 3, max: 3 })
    );
  });

  it('scales negative aggregates by their magnitude', () => {
    const data = generateNonTimedChartData({
      ...options,
      unit: 'KB',
      metricsList: response([
        {
          metric: { metric_name: 'm1' },
          values: [
            [1, '-512'],
            [2, '-512'],
          ],
        },
      ]),
    });

    expect(data.unit).toBe('MB');
    expect(data.slices[0].value).toBe(-1);
    expect(data.legendRows[0]).toEqual(
      expect.objectContaining({ avg: -0.5, last: -0.5, max: -0.5 })
    );
  });
});
