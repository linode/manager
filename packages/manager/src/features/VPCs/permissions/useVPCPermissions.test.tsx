import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VPC_ACCOUNT_PERMISSIONS } from './catalog';
import { useVPCPermissions } from './useVPCPermissions';

import type { VPCPermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkVPCPermissions: vi.fn(),
  useVPCPermissionMode: vi.fn(),
}));

vi.mock('./checkVPCPermissions', () => ({
  checkVPCPermissions: queryMocks.checkVPCPermissions,
}));

vi.mock('./useVPCPermissionMode', () => ({
  useVPCPermissionMode: queryMocks.useVPCPermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useVPCPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useVPCPermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkVPCPermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly VPCPermission[]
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
      () => useVPCPermissions('account', ['create_vpc']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ create_vpc: true });
    });

    expect(queryMocks.checkVPCPermissions).toHaveBeenCalledWith(
      'account',
      VPC_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('passes the entity id through for VPC checks', async () => {
    const { result } = renderHook(
      () => useVPCPermissions('vpc', ['update_vpc', 'delete_vpc'], 12),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({
        delete_vpc: true,
        update_vpc: true,
      });
    });

    expect(queryMocks.checkVPCPermissions).toHaveBeenCalledWith(
      'vpc',
      ['update_vpc', 'delete_vpc'],
      12,
      { mode: 'iam' }
    );
  });

  it('denies permissions while the mode is loading', () => {
    queryMocks.useVPCPermissionMode.mockReturnValue({
      isLoading: true,
    });

    const { result } = renderHook(
      () => useVPCPermissions('linode', ['update_linode'], 3),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ update_linode: false });
    expect(result.current.isLoading).toBe(true);
    expect(queryMocks.checkVPCPermissions).not.toHaveBeenCalled();
  });
});
