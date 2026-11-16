import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VOLUME_ACCOUNT_PERMISSIONS } from './catalog';
import { useVolumePermissions } from './useVolumePermissions';

import type { VolumePermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkVolumePermissions: vi.fn(),
  useVolumePermissionMode: vi.fn(),
}));

vi.mock('./checkVolumePermissions', () => ({
  checkVolumePermissions: queryMocks.checkVolumePermissions,
}));

vi.mock('./useVolumePermissionMode', () => ({
  useVolumePermissionMode: queryMocks.useVolumePermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useVolumePermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useVolumePermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkVolumePermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly VolumePermission[]
      ) => ({
        allowed: Object.fromEntries(
          permissionsToCheck.map((permission) => [permission, true])
        ),
        mode: 'iam',
      })
    );
  });

  it('fetches the account catalog and selects the requested subset', async () => {
    const { result } = renderHook(
      () => useVolumePermissions('account', ['create_volume']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ create_volume: true });
    });

    expect(queryMocks.checkVolumePermissions).toHaveBeenCalledWith(
      'account',
      VOLUME_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('passes the volume id through for entity checks', async () => {
    const { result } = renderHook(
      () =>
        useVolumePermissions('volume', ['update_volume', 'delete_volume'], 12),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({
        delete_volume: true,
        update_volume: true,
      });
    });

    expect(queryMocks.checkVolumePermissions).toHaveBeenCalledWith(
      'volume',
      ['update_volume', 'delete_volume'],
      12,
      { mode: 'iam' }
    );
  });

  it('denies permissions while the mode is loading', () => {
    queryMocks.useVolumePermissionMode.mockReturnValue({
      isLoading: true,
    });

    const { result } = renderHook(
      () => useVolumePermissions('linode', ['update_linode'], 3),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ update_linode: false });
    expect(result.current.isLoading).toBe(true);
    expect(queryMocks.checkVolumePermissions).not.toHaveBeenCalled();
  });
});
