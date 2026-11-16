import { regionFactory } from '@linode/utilities';
import { renderHook } from '@testing-library/react';

import { objectStorageRegionFactory } from 'src/factories';

import { useObjectStorageRegions } from './useObjectStorageRegions';

import type {
  APIError,
  ObjectStorageKeyClass,
  ObjectStorageRegion,
  Region,
} from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';

type QueryResult<T> = Pick<
  UseQueryResult<T, APIError[]>,
  'data' | 'error' | 'isError' | 'isLoading' | 'isPending'
>;

const mocks = vi.hoisted(() => ({
  useFlags: vi.fn<() => { objectStorageRegionsApiEndpoint?: boolean }>(),
  useRegionsQuery: vi.fn<(enabled: boolean) => QueryResult<Region[]>>(),
  useObjectStorageRegionsQuery:
    vi.fn<(enabled: boolean) => QueryResult<ObjectStorageRegion[]>>(),
}));

vi.mock('@linode/queries', async (importOriginal) => ({
  ...(await importOriginal()),
  useRegionsQuery: mocks.useRegionsQuery,
}));

vi.mock('src/hooks/useFlags', () => ({
  useFlags: mocks.useFlags,
}));

vi.mock('src/queries/object-storage/queries', () => ({
  useObjectStorageRegionsQuery: mocks.useObjectStorageRegionsQuery,
}));

const pendingQueryResult = {
  data: undefined,
  error: null,
  isError: false,
  isLoading: false,
  isPending: true,
};

describe('useObjectStorageRegions', () => {
  beforeEach(() => {
    mocks.useFlags.mockReset();
    mocks.useRegionsQuery.mockReset();
    mocks.useObjectStorageRegionsQuery.mockReset();
    mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: false });
    mocks.useRegionsQuery.mockReturnValue(pendingQueryResult);
    mocks.useObjectStorageRegionsQuery.mockReturnValue(pendingQueryResult);
  });

  it.each([
    { flag: undefined, enabled: true, legacy: false, objectStorage: false },
    { flag: false, enabled: true, legacy: true, objectStorage: false },
    { flag: true, enabled: true, legacy: false, objectStorage: true },
    { flag: undefined, enabled: false, legacy: false, objectStorage: false },
    { flag: false, enabled: false, legacy: false, objectStorage: false },
    { flag: true, enabled: false, legacy: false, objectStorage: false },
  ])(
    'gates queries when the flag is $flag and enabled is $enabled',
    ({ flag, enabled, legacy, objectStorage }) => {
      mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: flag });

      renderHook(() => useObjectStorageRegions({ enabled }));

      expect(mocks.useRegionsQuery).toHaveBeenCalledWith(legacy);
      expect(mocks.useObjectStorageRegionsQuery).toHaveBeenCalledWith(
        objectStorage
      );
    }
  );

  it('enables the legacy query when the flag is false', () => {
    renderHook(() => useObjectStorageRegions());

    expect(mocks.useRegionsQuery).toHaveBeenCalledWith(true);
    expect(mocks.useObjectStorageRegionsQuery).toHaveBeenCalledWith(false);
  });

  it.each([false, true])(
    'waits for the flag before enabling the selected query (flag: %s)',
    (flag) => {
      mocks.useFlags.mockReturnValue({});

      const { result, rerender } = renderHook(() => useObjectStorageRegions());

      expect(mocks.useRegionsQuery).toHaveBeenLastCalledWith(false);
      expect(mocks.useObjectStorageRegionsQuery).toHaveBeenLastCalledWith(
        false
      );
      expect(result.current).toMatchObject({
        objectStorageRegions: undefined,
        errors: null,
        isError: false,
        isLoading: true,
        isPending: true,
      });

      mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: flag });
      rerender();

      expect(mocks.useRegionsQuery).toHaveBeenLastCalledWith(!flag);
      expect(mocks.useObjectStorageRegionsQuery).toHaveBeenLastCalledWith(flag);
    }
  );

  it('is pending but not loading when disabled while the flag is unresolved', () => {
    mocks.useFlags.mockReturnValue({});

    const { result } = renderHook(() =>
      useObjectStorageRegions({ enabled: false })
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isPending).toBe(true);
  });

  it.each<null | ObjectStorageKeyClass>([null, 'E', 'IA'])(
    'filters legacy regions for supported key class %s',
    (supportedKeyClass) => {
      const objectStorageRegion = regionFactory.build({
        capabilities: ['Object Storage'],
      });
      mocks.useRegionsQuery.mockReturnValue({
        ...pendingQueryResult,
        data: [
          objectStorageRegion,
          regionFactory.build({ capabilities: ['Linodes'] }),
        ],
        isPending: false,
      });

      const { result } = renderHook(() =>
        useObjectStorageRegions({ supportedKeyClass })
      );

      expect(result.current.objectStorageRegions).toEqual(
        supportedKeyClass === 'IA' ? [] : [objectStorageRegion]
      );
    }
  );

  it('converts Object Storage regions to the Region shape', () => {
    const region = objectStorageRegionFactory.build({
      id: 'us-east',
      country: 'us',
      label: 'Newark, NJ',
    });
    mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: true });
    mocks.useObjectStorageRegionsQuery.mockReturnValue({
      ...pendingQueryResult,
      data: [region],
      isPending: false,
    });

    const { result } = renderHook(() => useObjectStorageRegions());

    expect(result.current.objectStorageRegions).toEqual([
      {
        id: 'us-east',
        country: 'us',
        label: 'Newark, NJ',
        capabilities: ['Object Storage'],
        status: 'ok',
        site_type: 'core',
        monitors: { metrics: [], alerts: [] },
        placement_group_limits: {
          maximum_linodes_per_flexible_pg: null,
          maximum_linodes_per_pg: null,
          maximum_pgs_per_customer: null,
        },
        resolvers: { ipv4: '', ipv6: '' },
      },
    ]);
  });

  it.each<null | ObjectStorageKeyClass>([null, 'E', 'IA'])(
    'filters Object Storage regions for supported key class %s',
    (supportedKeyClass) => {
      const regions = [
        objectStorageRegionFactory.build({ supported_key_classes: ['E'] }),
        objectStorageRegionFactory.build({ supported_key_classes: ['IA'] }),
        objectStorageRegionFactory.build({
          supported_key_classes: ['E', 'IA'],
        }),
        objectStorageRegionFactory.build({ supported_key_classes: undefined }),
      ];
      mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: true });
      mocks.useObjectStorageRegionsQuery.mockReturnValue({
        ...pendingQueryResult,
        data: regions,
        isPending: false,
      });

      const { result } = renderHook(() =>
        useObjectStorageRegions({ supportedKeyClass })
      );

      const expectedRegions = supportedKeyClass
        ? regions.filter((region) =>
            region.supported_key_classes?.includes(supportedKeyClass)
          )
        : regions;
      expect(result.current.objectStorageRegions?.map(({ id }) => id)).toEqual(
        expectedRegions.map(({ id }) => id)
      );
    }
  );

  describe.each([false, true])('with endpoint flag %s', (flag) => {
    beforeEach(() => {
      mocks.useFlags.mockReturnValue({ objectStorageRegionsApiEndpoint: flag });
    });

    it.each([undefined, []])('handles region data %j', (data) => {
      mocks.useRegionsQuery.mockReturnValue({ ...pendingQueryResult, data });
      mocks.useObjectStorageRegionsQuery.mockReturnValue({
        ...pendingQueryResult,
        data,
      });

      const { result } = renderHook(() => useObjectStorageRegions());

      expect(result.current.objectStorageRegions).toEqual(data);
    });

    it('reports loading and pending while the selected query is fetching', () => {
      const selectedQuery = flag
        ? mocks.useObjectStorageRegionsQuery
        : mocks.useRegionsQuery;
      selectedQuery.mockReturnValue({
        ...pendingQueryResult,
        isLoading: true,
      });

      const { result } = renderHook(() => useObjectStorageRegions());

      expect(result.current.isLoading).toBe(true);
      expect(result.current.isPending).toBe(true);
    });

    it('ignores the inactive query pending state after the selected query succeeds', () => {
      const selectedQuery = flag
        ? mocks.useObjectStorageRegionsQuery
        : mocks.useRegionsQuery;
      selectedQuery.mockReturnValue({
        ...pendingQueryResult,
        data: [],
        isPending: false,
      });

      const { result } = renderHook(() => useObjectStorageRegions());

      expect(result.current.objectStorageRegions).toEqual([]);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isPending).toBe(false);
    });

    it('forwards errors from the selected query', () => {
      const errors = [{ reason: 'Unable to load regions' }];
      const selectedQuery = flag
        ? mocks.useObjectStorageRegionsQuery
        : mocks.useRegionsQuery;
      selectedQuery.mockReturnValue({
        ...pendingQueryResult,
        error: errors,
        isError: true,
        isPending: false,
      });

      const { result } = renderHook(() => useObjectStorageRegions());

      expect(result.current.errors).toBe(errors);
      expect(result.current.isError).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isPending).toBe(false);
    });
  });
});
