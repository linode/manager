import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import * as React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FIREWALL_ACCOUNT_PERMISSIONS } from './catalog';
import { useFirewallPermissions } from './useFirewallPermissions';

import type { FirewallPermission } from './catalog';

const queryMocks = vi.hoisted(() => ({
  checkFirewallPermissions: vi.fn(),
  useFirewallPermissionMode: vi.fn(),
}));

vi.mock('./checkFirewallPermissions', () => ({
  checkFirewallPermissions: queryMocks.checkFirewallPermissions,
}));

vi.mock('./useFirewallPermissionMode', () => ({
  useFirewallPermissionMode: queryMocks.useFirewallPermissionMode,
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useFirewallPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useFirewallPermissionMode.mockReturnValue({
      data: 'iam',
      isLoading: false,
    });
    queryMocks.checkFirewallPermissions.mockImplementation(
      async (
        _accessType: string,
        permissionsToCheck: readonly FirewallPermission[]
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
      () => useFirewallPermissions('account', ['create_firewall']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({ create_firewall: true });
    });

    expect(queryMocks.checkFirewallPermissions).toHaveBeenCalledWith(
      'account',
      FIREWALL_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  });

  it('passes the entity id through for firewall checks', async () => {
    const { result } = renderHook(
      () =>
        useFirewallPermissions(
          'firewall',
          ['update_firewall', 'delete_firewall'],
          12
        ),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({
        delete_firewall: true,
        update_firewall: true,
      });
    });

    expect(queryMocks.checkFirewallPermissions).toHaveBeenCalledWith(
      'firewall',
      ['update_firewall', 'delete_firewall'],
      12,
      { mode: 'iam' }
    );
  });

  it('denies permissions while the mode is loading', () => {
    queryMocks.useFirewallPermissionMode.mockReturnValue({
      isLoading: true,
    });

    const { result } = renderHook(
      () => useFirewallPermissions('linode', ['update_linode'], 3),
      { wrapper: createWrapper() }
    );

    expect(result.current.data).toEqual({ update_linode: false });
    expect(result.current.isLoading).toBe(true);
    expect(queryMocks.checkFirewallPermissions).not.toHaveBeenCalled();
  });
});
