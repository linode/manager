import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ENTITY_TRANSFER_ACCOUNT_PERMISSIONS } from './catalog';
import { useEntityTransferPermissions } from './useEntityTransferPermissions';

import type { EntityTransferPermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkEntityTransferPermissions: vi.fn(),
  useEntityTransferPermissionMode: vi.fn(),
}));

vi.mock('./checkEntityTransferPermissions', () => ({
  checkEntityTransferPermissions: queryMocks.checkEntityTransferPermissions,
}));

vi.mock('./useEntityTransferPermissionMode', () => ({
  useEntityTransferPermissionMode: queryMocks.useEntityTransferPermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useEntityTransferPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useEntityTransferPermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkEntityTransferPermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly EntityTransferPermission[]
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
      () =>
        useEntityTransferPermissions('account', ['create_service_transfer']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ create_service_transfer: true });
    });

    expect(queryMocks.checkEntityTransferPermissions).toHaveBeenCalledWith(
      'account',
      ENTITY_TRANSFER_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('denies every permission while the check is in flight', () => {
    queryMocks.checkEntityTransferPermissions.mockReturnValue(
      new Promise(() => {})
    );

    const { result } = renderHook(
      () =>
        useEntityTransferPermissions('account', ['accept_service_transfer']),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ accept_service_transfer: false });
    expect(result.current.isLoading).toBe(true);
  });
});
