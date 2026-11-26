import { convertResourceMetric, pluralizeMetric } from './utils';

const queryMocks = vi.hoisted(() => ({
  useObjectStorageEndpointsQuery: vi.fn().mockReturnValue({}),
}));

vi.mock('src/queries/object-storage/queries', () => {
  const actual = vi.importActual('src/queries/object-storage/queries');
  return {
    ...actual,
    useObjectStorageEndpointsQuery: queryMocks.useObjectStorageEndpointsQuery,
  };
});

describe('convertResourceMetric', () => {
  it('should convert the resource metric to a human readable format', () => {
    const resourceMetric = 'byte';
    const usage = 1e6;
    const limit = 1e8;

    const result = convertResourceMetric({
      initialResourceMetric: resourceMetric,
      initialUsage: usage,
      initialLimit: limit,
    });

    expect(result).toEqual({
      convertedLimit: 95.4,
      convertedResourceMetric: 'MB',
      convertedUsage: 0.95,
    });
  });

  it('should convert credits to IUs rounded to two decimals', () => {
    const result = convertResourceMetric({
      initialResourceMetric: 'inference unit',
      initialUsage: 178_994_567.89, // 17,899.456789 IUs
      initialLimit: 450_000_000, // 45,000 IUs
    });

    expect(result).toEqual({
      convertedLimit: 45_000,
      convertedResourceMetric: 'IUs',
      convertedUsage: 17_899.46,
    });
  });
});

describe('pluralizeMetric', () => {
  it('should not pluralize if the value is 1', () => {
    const value = 1;
    const unit = 'CPU';

    const result = pluralizeMetric(value, unit);

    expect(result).toEqual('CPU');
  });

  it('should pluralize the resource metric if the value is greater than 1', () => {
    const value = 100;
    const unit = 'CPU';

    const result = pluralizeMetric(value, unit);

    expect(result).toEqual('CPUs');
  });
});
