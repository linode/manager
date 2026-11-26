import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';

import {
  useInferenceAccountPermissions,
  useInferenceApiKeyEntityPermissions,
} from '../hooks/useInferenceApiKeyPermissions';
import {
  INFERENCE_ACCOUNT_PERMISSIONS,
  INFERENCE_ENTITY_PERMISSIONS,
} from './catalog';

const mocks = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  profile: { username: 'permission-user', restricted: true },
  entityChecksEnabled: true as boolean | undefined,
}));

vi.mock('./client', () => ({
  inferencePermissions: { checkPermissions: mocks.checkPermissions },
}));
vi.mock('src/hooks/useFlags', () => ({
  useFlags: () => ({
    inferenceApiKeyEntityPermissions: mocks.entityChecksEnabled,
  }),
}));
vi.mock('../../../../../queries/src/profile', () => ({
  useProfile: () => ({ data: mocks.profile }),
}));

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper };
};

beforeEach(() => {
  mocks.checkPermissions
    .mockReset()
    .mockResolvedValue({ allowed: {}, mode: 'iam' });
  mocks.profile = { username: 'permission-user', restricted: true };
  mocks.entityChecksEnabled = true;
});

it.each([false, undefined])(
  'bypasses entity checks, but not account checks, when the flag is %s',
  async (flag) => {
    mocks.entityChecksEnabled = flag;
    const { wrapper } = setup();
    const { result } = renderHook(
      () => ({
        account: useInferenceAccountPermissions(),
        entity: useInferenceApiKeyEntityPermissions(41),
      }),
      { wrapper }
    );

    expect(result.current.entity.isChecking).toBe(false);
    for (const permission of INFERENCE_ENTITY_PERMISSIONS) {
      expect(result.current.entity.can(permission)).toBe(true);
    }
    expect(result.current.entity.can('create_inference_api_key')).toBe(false);
    expect(
      result.current.entity.can('create_playground_inference_api_key')
    ).toBe(false);
    await result.current.entity.refetch();
    await waitFor(() => expect(result.current.account.isChecking).toBe(false));
    expect(result.current.account.can('create_inference_api_key')).toBe(false);
    expect(mocks.checkPermissions).toHaveBeenCalledExactlyOnceWith(
      'account',
      INFERENCE_ACCOUNT_PERMISSIONS,
      undefined,
      { mode: 'iam' }
    );
  }
);

it('switches entity enforcement when the flag changes without reusing bypass permissions', async () => {
  mocks.entityChecksEnabled = false;
  const { wrapper } = setup();
  const { result, rerender } = renderHook(
    () => useInferenceApiKeyEntityPermissions(41),
    { wrapper }
  );
  expect(result.current.can('update_inference_api_key')).toBe(true);
  expect(mocks.checkPermissions).not.toHaveBeenCalled();

  mocks.entityChecksEnabled = true;
  rerender();
  expect(result.current.can('update_inference_api_key')).toBe(false);
  await waitFor(() => expect(result.current.isChecking).toBe(false));
  expect(mocks.checkPermissions).toHaveBeenCalledExactlyOnceWith(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    41,
    { mode: 'iam' }
  );

  mocks.entityChecksEnabled = false;
  rerender();
  expect(result.current.can('update_inference_api_key')).toBe(true);
  await result.current.refetch();
  expect(mocks.checkPermissions).toHaveBeenCalledOnce();
});

it('isolates results by key and shares a lookup for consumers of the same key', async () => {
  mocks.checkPermissions.mockImplementation(
    async (_scope, _permissions, keyId) => ({
      allowed: { update_inference_api_key: keyId === 41 },
      mode: 'iam',
    })
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      first: useInferenceApiKeyEntityPermissions(41),
      shared: useInferenceApiKeyEntityPermissions(41),
      second: useInferenceApiKeyEntityPermissions(42),
    }),
    { wrapper }
  );
  await waitFor(() => expect(result.current.first.isChecking).toBe(false));
  await waitFor(() => expect(result.current.second.isChecking).toBe(false));
  expect(result.current.first.can('update_inference_api_key')).toBe(true);
  expect(result.current.shared.can('update_inference_api_key')).toBe(true);
  expect(result.current.second.can('update_inference_api_key')).toBe(false);
  expect(mocks.checkPermissions).toHaveBeenCalledTimes(2);
  expect(mocks.checkPermissions).toHaveBeenCalledWith(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    42,
    { mode: 'iam' }
  );
});

it.each(['username', 'restriction'])(
  'does not reuse account or entity grants after the %s changes',
  async (context) => {
    mocks.checkPermissions
      .mockResolvedValueOnce({
        allowed: { create_inference_api_key: true },
        mode: 'iam',
      })
      .mockResolvedValueOnce({
        allowed: { update_inference_api_key: true },
        mode: 'iam',
      });
    const { wrapper } = setup();
    const { result, rerender } = renderHook(
      () => ({
        account: useInferenceAccountPermissions(),
        entity: useInferenceApiKeyEntityPermissions(41),
      }),
      { wrapper }
    );
    await waitFor(() =>
      expect(result.current.account.can('create_inference_api_key')).toBe(true)
    );
    await waitFor(() =>
      expect(result.current.entity.can('update_inference_api_key')).toBe(true)
    );

    mocks.profile = {
      username: context === 'username' ? 'another-user' : 'permission-user',
      restricted: context !== 'restriction',
    };
    rerender();
    expect(result.current.account.can('create_inference_api_key')).toBe(false);
    expect(result.current.entity.can('update_inference_api_key')).toBe(false);
    await waitFor(() => expect(result.current.account.isChecking).toBe(false));
    await waitFor(() => expect(result.current.entity.isChecking).toBe(false));
    expect(mocks.checkPermissions).toHaveBeenCalledTimes(4);
  }
);

it('delegates unrestricted checks and uses the returned decision rather than a local allowance', async () => {
  mocks.profile.restricted = false;
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });
  expect(result.current.isChecking).toBe(true);
  expect(result.current.can('view_inference_api_key')).toBe(false);
  await waitFor(() => expect(result.current.isChecking).toBe(false));
  expect(result.current.can('view_inference_api_key')).toBe(false);
  expect(mocks.checkPermissions).toHaveBeenCalledExactlyOnceWith(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    41,
    { mode: 'iam' }
  );
});

it('does not lookup or retry permissions for missing users, missing keys, or disabled callers', async () => {
  mocks.profile.username = '';
  const { wrapper } = setup();
  const { result, unmount } = renderHook(
    () => ({
      account: useInferenceAccountPermissions(),
      entity: useInferenceApiKeyEntityPermissions(41),
    }),
    { wrapper }
  );
  expect(result.current.account.can('create_inference_api_key')).toBe(false);
  expect(result.current.entity.can('view_inference_api_key')).toBe(false);
  await result.current.account.refetch();
  await result.current.entity.refetch();
  unmount();
  mocks.profile.username = 'permission-user';
  const disabled = renderHook(
    () => ({
      missing: useInferenceApiKeyEntityPermissions(undefined),
      caller: useInferenceApiKeyEntityPermissions(41, false),
    }),
    { wrapper }
  );
  expect(disabled.result.current.missing.can('view_inference_api_key')).toBe(
    false
  );
  expect(disabled.result.current.caller.can('view_inference_api_key')).toBe(
    false
  );
  mocks.entityChecksEnabled = false;
  disabled.rerender();
  expect(disabled.result.current.missing.can('view_inference_api_key')).toBe(
    false
  );
  expect(disabled.result.current.caller.can('view_inference_api_key')).toBe(
    false
  );
  await disabled.result.current.missing.refetch();
  await disabled.result.current.caller.refetch();
  expect(mocks.checkPermissions).not.toHaveBeenCalled();
});

it('retains a cached allowance after failed refresh and replaces it with a successful denial', async () => {
  mocks.checkPermissions.mockResolvedValueOnce({
    allowed: { update_inference_api_key: true },
    mode: 'iam',
  });
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });
  await waitFor(() =>
    expect(result.current.can('update_inference_api_key')).toBe(true)
  );
  mocks.checkPermissions.mockRejectedValueOnce(new Error('Lookup failed'));
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.can('update_inference_api_key')).toBe(true);
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() => expect(result.current.isError).toBe(false));
  expect(result.current.can('update_inference_api_key')).toBe(false);
});

it.each(['account', 'inference_api_key'])(
  'keeps view decisions separate when only %s allows access',
  async (allowedScope) => {
    mocks.checkPermissions.mockImplementation(async (scope) => ({
      allowed: { view_inference_api_key: scope === allowedScope },
      mode: 'iam',
    }));
    const { wrapper } = setup();
    const { result } = renderHook(
      () => ({
        account: useInferenceAccountPermissions(),
        entity: useInferenceApiKeyEntityPermissions(41),
      }),
      { wrapper }
    );
    await waitFor(() => expect(result.current.account.isChecking).toBe(false));
    await waitFor(() => expect(result.current.entity.isChecking).toBe(false));
    expect(result.current.account.can('view_inference_api_key')).toBe(
      allowedScope === 'account'
    );
    expect(result.current.entity.can('view_inference_api_key')).toBe(
      allowedScope === 'inference_api_key'
    );
  }
);

it('does not couple an account lookup failure to a successful entity check', async () => {
  mocks.checkPermissions.mockImplementation(async (scope) => {
    if (scope === 'account') throw new Error('Account lookup failed');
    return { allowed: { view_inference_api_key: true }, mode: 'iam' };
  });
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      account: useInferenceAccountPermissions(),
      entity: useInferenceApiKeyEntityPermissions(41),
    }),
    { wrapper }
  );
  await waitFor(() => expect(result.current.account.isError).toBe(true));
  await waitFor(() =>
    expect(result.current.entity.can('view_inference_api_key')).toBe(true)
  );
});

it('denies access after an initial lookup rejection and recovers on explicit retry', async () => {
  mocks.checkPermissions.mockRejectedValueOnce(new Error('Lookup failed'));
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.can('view_inference_api_key')).toBe(false);
  mocks.checkPermissions.mockResolvedValueOnce({
    allowed: { view_inference_api_key: true },
    mode: 'iam',
  });
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() =>
    expect(result.current.can('view_inference_api_key')).toBe(true)
  );
  expect(result.current.isError).toBe(false);
});
