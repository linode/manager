import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NODEBALANCER_ACCOUNT_PERMISSIONS } from './catalog';
import { useNodeBalancerPermissions } from './useNodeBalancerPermissions';

import type { NodeBalancerPermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkNodeBalancerPermissions: vi.fn(),
  useNodeBalancerPermissionMode: vi.fn(),
}));

vi.mock('./checkNodeBalancerPermissions', () => ({
  checkNodeBalancerPermissions: queryMocks.checkNodeBalancerPermissions,
}));

vi.mock('./useNodeBalancerPermissionMode', () => ({
  useNodeBalancerPermissionMode: queryMocks.useNodeBalancerPermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useNodeBalancerPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useNodeBalancerPermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkNodeBalancerPermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly NodeBalancerPermission[]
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
      () => useNodeBalancerPermissions('account', ['create_nodebalancer']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ create_nodebalancer: true });
    });

    expect(queryMocks.checkNodeBalancerPermissions).toHaveBeenCalledWith(
      'account',
      NODEBALANCER_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('passes the entity id through for NodeBalancer checks', async () => {
    const { result } = renderHook(
      () =>
        useNodeBalancerPermissions(
          'nodebalancer',
          ['update_nodebalancer', 'delete_nodebalancer'],
          12
        ),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({
        delete_nodebalancer: true,
        update_nodebalancer: true,
      });
    });

    expect(queryMocks.checkNodeBalancerPermissions).toHaveBeenCalledWith(
      'nodebalancer',
      ['update_nodebalancer', 'delete_nodebalancer'],
      12,
      { mode: 'iam' }
    );
  });

  it('denies permissions while the mode is loading', () => {
    queryMocks.useNodeBalancerPermissionMode.mockReturnValue({
      isLoading: true,
    });

    const { result } = renderHook(
      () =>
        useNodeBalancerPermissions('nodebalancer', ['update_nodebalancer'], 3),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ update_nodebalancer: false });
    expect(result.current.isLoading).toBe(true);
    expect(queryMocks.checkNodeBalancerPermissions).not.toHaveBeenCalled();
  });
});
