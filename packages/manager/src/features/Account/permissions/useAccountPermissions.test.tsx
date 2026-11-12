import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ACCOUNT_PERMISSIONS } from './catalog';
import { useAccountPermissions } from './useAccountPermissions';

import type { AccountPermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkAccountPermissions: vi.fn(),
  useAccountPermissionMode: vi.fn(),
}));

vi.mock('./checkAccountPermissions', () => ({
  checkAccountPermissions: queryMocks.checkAccountPermissions,
}));

vi.mock('./useAccountPermissionMode', () => ({
  useAccountPermissionMode: queryMocks.useAccountPermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useAccountPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useAccountPermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkAccountPermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly AccountPermission[]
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
      () => useAccountPermissions('account', ['update_account_settings']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ update_account_settings: true });
    });

    expect(queryMocks.checkAccountPermissions).toHaveBeenCalledWith(
      'account',
      ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('denies every permission while the check is in flight', () => {
    queryMocks.checkAccountPermissions.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(
      () => useAccountPermissions('account', ['enable_managed']),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ enable_managed: false });
    expect(result.current.isLoading).toBe(true);
  });

  it('does not run the check when disabled', () => {
    const { result } = renderHook(
      () =>
        useAccountPermissions(
          'account',
          ['view_volume_quota_usage'],
          undefined,
          false
        ),
      { wrapper: createWrapper() }
    );

    expect(queryMocks.checkAccountPermissions).not.toHaveBeenCalled();
    expect(result.current.data).toEqual({ view_volume_quota_usage: false });
  });

  it('waits for the permission mode before checking', () => {
    queryMocks.useAccountPermissionMode.mockReturnValue({
      data: undefined,
      isLoading: true,
    });

    const { result } = renderHook(
      () => useAccountPermissions('account', ['cancel_account']),
      { wrapper: createWrapper() }
    );

    expect(queryMocks.checkAccountPermissions).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(true);
  });
});
