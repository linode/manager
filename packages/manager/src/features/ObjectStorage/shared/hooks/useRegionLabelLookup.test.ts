import { regionFactory } from '@linode/utilities';
import { renderHook } from '@testing-library/react';

import { useRegionLabelLookup } from './useRegionLabelLookup';

import type { useObjectStorageRegions } from './useObjectStorageRegions';

const mocks = vi.hoisted(() => ({
  useObjectStorageRegions: vi.fn<typeof useObjectStorageRegions>(),
}));

vi.mock(
  'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions',
  () => ({
    useObjectStorageRegions: mocks.useObjectStorageRegions,
  })
);

const defaultRegionsResult: ReturnType<typeof useObjectStorageRegions> = {
  errors: null,
  isError: false,
  isLoading: false,
  isPending: false,
  objectStorageRegions: undefined,
};

describe('useRegionLabelLookup', () => {
  beforeEach(() => {
    mocks.useObjectStorageRegions.mockReset();
    mocks.useObjectStorageRegions.mockReturnValue(defaultRegionsResult);
  });

  it('returns labels for the supplied Object Storage regions', () => {
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions: [
        regionFactory.build({ id: 'us-east', label: 'Newark' }),
        regionFactory.build({ id: 'us-ord', label: 'Chicago' }),
      ],
    });

    const { result } = renderHook(() => useRegionLabelLookup());

    expect(result.current.regionLabelLookup.get('us-east')).toBe('Newark');
    expect(result.current.regionLabelLookup.get('us-ord')).toBe('Chicago');
  });

  it.each([undefined, []])(
    'handles missing or empty region data (%j)',
    (objectStorageRegions) => {
      mocks.useObjectStorageRegions.mockReturnValue({
        ...defaultRegionsResult,
        objectStorageRegions,
      });

      const { result } = renderHook(() => useRegionLabelLookup());

      expect(result.current.regionLabelLookup.get('us-east')).toBe('us-east');
    }
  );

  it('falls back to the region ID when the region is not found', () => {
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions: [
        regionFactory.build({ id: 'us-east', label: 'Newark' }),
      ],
    });

    const { result } = renderHook(() => useRegionLabelLookup());

    expect(result.current.regionLabelLookup.get('unknown-region')).toBe(
      'unknown-region'
    );
  });

  it('preserves empty labels instead of using the fallback', () => {
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions: [regionFactory.build({ id: 'us-east', label: '' })],
    });

    const { result } = renderHook(() => useRegionLabelLookup());

    expect(result.current.regionLabelLookup.get('us-east')).toBe('');
  });

  it.each([
    { errors: null, isError: false, isLoading: false },
    { errors: null, isError: false, isLoading: true },
    {
      errors: [{ reason: 'Unable to load regions' }],
      isError: true,
      isLoading: false,
    },
    {
      errors: [
        { reason: 'Unable to load regions' },
        { reason: 'Object Storage request failed' },
      ],
      isError: true,
      isLoading: false,
    },
  ])(
    'forwards errors and status ($isError, $isLoading, $errors)',
    ({ errors, isError, isLoading }) => {
      mocks.useObjectStorageRegions.mockReturnValue({
        ...defaultRegionsResult,
        errors,
        isError,
        isLoading,
      });

      const { result } = renderHook(() => useRegionLabelLookup());

      expect(result.current.errors).toBe(errors);
      expect(result.current.isError).toBe(isError);
      expect(result.current.isLoading).toBe(isLoading);
    }
  );

  it('keeps the lookup and getter stable when only status changes', () => {
    const objectStorageRegions = [
      regionFactory.build({ id: 'us-east', label: 'Newark' }),
    ];
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions,
    });

    const { result, rerender } = renderHook(() => useRegionLabelLookup());
    const initialLookup = result.current.regionLabelLookup;

    rerender();

    expect(result.current.regionLabelLookup).toBe(initialLookup);
    expect(result.current.regionLabelLookup.get).toBe(initialLookup.get);

    const errors = [{ reason: 'Unable to load regions' }];
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions,
      errors,
      isError: true,
      isLoading: true,
    });
    rerender();

    expect(result.current.regionLabelLookup).toBe(initialLookup);
    expect(result.current.regionLabelLookup.get).toBe(initialLookup.get);
    expect(result.current.errors).toBe(errors);
    expect(result.current.isError).toBe(true);
    expect(result.current.isLoading).toBe(true);
  });

  it('refreshes labels and removes stale entries when region data changes', () => {
    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions: [
        regionFactory.build({ id: 'us-east', label: 'Newark' }),
        regionFactory.build({ id: 'us-ord', label: 'Chicago' }),
      ],
    });

    const { result, rerender } = renderHook(() => useRegionLabelLookup());
    const initialLookup = result.current.regionLabelLookup;

    mocks.useObjectStorageRegions.mockReturnValue({
      ...defaultRegionsResult,
      objectStorageRegions: [
        regionFactory.build({ id: 'us-east', label: 'Updated label' }),
      ],
    });
    rerender();

    expect(result.current.regionLabelLookup).not.toBe(initialLookup);
    expect(result.current.regionLabelLookup.get('us-east')).toBe(
      'Updated label'
    );
    expect(result.current.regionLabelLookup.get('us-ord')).toBe('us-ord');
  });
});
