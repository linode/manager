import { renderHook } from '@testing-library/react';

import { databaseTypeFactory } from 'src/factories';

import { useIsDatabasesEnabled } from './useIsDatabasesEnabled';

const queryMocks = vi.hoisted(() => ({
  useAccount: vi.fn().mockReturnValue({}),
  useDatabaseTypesQuery: vi.fn().mockReturnValue({}),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useAccount: queryMocks.useAccount,
    useDatabaseTypesQuery: queryMocks.useDatabaseTypesQuery,
  };
});

describe('useIsDatabasesEnabled', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enables databases for restricted users when database types are available', () => {
    queryMocks.useDatabaseTypesQuery.mockReturnValue({
      data: databaseTypeFactory.buildList(1),
    });

    const { result } = renderHook(() => useIsDatabasesEnabled());

    expect(queryMocks.useDatabaseTypesQuery).toHaveBeenCalledWith(
      { platform: 'rdbms-default' },
      true
    );
    expect(result.current).toBe(true);
  });
});
