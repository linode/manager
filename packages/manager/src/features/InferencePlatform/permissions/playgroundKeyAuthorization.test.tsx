import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';

import { useInferencePlaygroundKeyAuthorization } from '../hooks/useInferenceApiKeyPermissions';
import { INFERENCE_ENTITY_PERMISSIONS } from './catalog';
import { inferencePermissionQueries } from './queries';

const mocks = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  profile: { username: 'permission-user', restricted: true },
  entityChecksEnabled: true as boolean | undefined,
  canCreate: true,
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

const setup = async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = renderHook(() => useInferencePlaygroundKeyAuthorization(), {
    wrapper,
  });
  await waitFor(() =>
    expect(hook.result.current.permissions.isChecking).toBe(false)
  );
  return { ...hook, client };
};

beforeEach(() => {
  mocks.profile = { username: 'permission-user', restricted: true };
  mocks.entityChecksEnabled = true;
  mocks.canCreate = true;
  mocks.checkPermissions.mockReset().mockImplementation(async (scope) => ({
    allowed:
      scope === 'account'
        ? { create_playground_inference_api_key: mocks.canCreate }
        : { update_inference_api_key: true },
    mode: 'iam',
  }));
});

it('uses the current flag to bypass or enforce rotation checks without remounting', async () => {
  mocks.entityChecksEnabled = false;
  const { result, rerender } = await setup();
  mocks.checkPermissions.mockClear();
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  expect(mocks.checkPermissions).not.toHaveBeenCalled();

  mocks.entityChecksEnabled = true;
  rerender();
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  expect(mocks.checkPermissions).toHaveBeenCalledExactlyOnceWith(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    71,
    { mode: 'iam' }
  );

  mocks.entityChecksEnabled = undefined;
  rerender();
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  expect(mocks.checkPermissions).toHaveBeenCalledOnce();
});

it('requires update permission for unrestricted rotation rather than assuming access', async () => {
  mocks.profile.restricted = false;
  const { result } = await setup();
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  mocks.checkPermissions.mockResolvedValueOnce({
    allowed: { view_inference_api_key: true, update_inference_api_key: false },
    mode: 'iam',
  });
  await expect(result.current.authorizeRotation(71)).resolves.toBe(false);
  expect(mocks.checkPermissions).toHaveBeenLastCalledWith(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    71,
    { mode: 'iam' }
  );
});

it('fetches a fresh decision for the exact key without query retries and permits an explicit retry', async () => {
  const { result, client } = await setup();
  client.setDefaultOptions({
    queries: { retry: 3, retryDelay: 0, staleTime: Infinity },
  });
  mocks.checkPermissions.mockClear();
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  const error = new Error('Lookup failed');
  mocks.checkPermissions.mockRejectedValueOnce(error);
  await expect(result.current.authorizeRotation(71)).rejects.toBe(error);
  expect(mocks.checkPermissions).toHaveBeenCalledTimes(2);
  await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
  expect(mocks.checkPermissions).toHaveBeenCalledTimes(3);
});

it.each([true, false])(
  'requires account access before rotation with entity checks=%s',
  async (flag) => {
    mocks.entityChecksEnabled = flag;
    mocks.canCreate = false;
    const { result } = await setup();
    mocks.checkPermissions.mockClear();
    await expect(result.current.authorizeRotation(71)).rejects.toThrow(
      'permission'
    );
    expect(mocks.checkPermissions).not.toHaveBeenCalled();
  }
);

it('rejects rotation after the username disappears even with cached account access', async () => {
  const { result, rerender } = await setup();
  mocks.profile.username = '';
  rerender();
  mocks.checkPermissions.mockClear();
  await expect(result.current.authorizeRotation(71)).rejects.toThrow(
    'permission'
  );
  expect(mocks.checkPermissions).not.toHaveBeenCalled();
});

it.each([true, false])(
  'does not authorize a missing key with entity checks=%s',
  async (flag) => {
    mocks.entityChecksEnabled = flag;
    const { result } = await setup();
    mocks.checkPermissions.mockClear();
    await expect(result.current.authorizeRotation(0)).resolves.toBe(false);
    expect(mocks.checkPermissions).not.toHaveBeenCalled();
  }
);

it.each(['username', 'restriction', 'account permission', 'flag'])(
  'rejects pending rotation when %s changes',
  async (context) => {
    const { result, rerender, client } = await setup();
    let resolveLookup!: (value: {
      allowed: { update_inference_api_key: boolean };
      mode: 'iam';
    }) => void;
    mocks.checkPermissions.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLookup = resolve;
        })
    );
    const rotation = result.current.authorizeRotation(71);
    const rejection = expect(rotation).rejects.toThrow('access has changed');
    if (context === 'username') mocks.profile.username = 'another-user';
    if (context === 'restriction') mocks.profile.restricted = false;
    if (context === 'flag') mocks.entityChecksEnabled = false;
    if (context === 'account permission') {
      await act(async () => {
        client.setQueryData(
          inferencePermissionQueries.account('permission-user', true).queryKey,
          {
            allowed: { create_playground_inference_api_key: false },
            mode: 'iam',
          }
        );
      });
    }
    rerender();
    resolveLookup({ allowed: { update_inference_api_key: true }, mode: 'iam' });
    await rejection;
  }
);
