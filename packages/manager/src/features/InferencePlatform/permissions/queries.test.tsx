import { computeUiCoreApi } from '@akamai/compute-ui-core/api';
import { clearProfileCache } from '@akamai/compute-ui-core/profile';
import { profileFactory } from '@linode/utilities';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import React from 'react';

import { server } from 'src/mocks/testServer';

import {
  useInferenceAccountPermissions,
  useInferenceApiKeyEntityPermissions,
} from '../hooks/useInferenceApiKeyPermissions';

const mocks = vi.hoisted(() => {
  const username = 'permission-user';
  return {
    username,
    profile: { username, restricted: true },
    entityChecksEnabled: true as boolean | undefined,
  };
});

vi.mock('src/hooks/useFlags', () => ({
  useFlags: () => ({
    inferenceApiKeyEntityPermissions: mocks.entityChecksEnabled,
  }),
}));

vi.mock('../../../../../queries/src/profile', () => ({
  useProfile: () => ({ data: mocks.profile }),
}));

const accountRequest = vi.fn();
const entityRequest = vi.fn();
const permissionFailure = () =>
  HttpResponse.json(
    { errors: [{ reason: 'Permission lookup failed' }] },
    { status: 403 }
  );

const setup = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

beforeEach(() => {
  vi.clearAllMocks();
  clearProfileCache();
  mocks.entityChecksEnabled = true;
  mocks.profile = { username: mocks.username, restricted: true };
  accountRequest.mockReset().mockImplementation(() => HttpResponse.json([]));
  entityRequest.mockReset().mockImplementation(() => HttpResponse.json([]));
  computeUiCoreApi.configure({ prefixUrl: 'https://api.example.test/v4' });
  server.use(
    http.get('*/v4/profile', () =>
      HttpResponse.json(profileFactory.build(mocks.profile))
    ),
    http.get('*/v4beta/iam/users/:username/permissions/account', ({ params }) =>
      accountRequest(params.username)
    ),
    http.get(
      '*/v4beta/iam/users/:username/permissions/inference_api_key/:keyId',
      ({ params }) => entityRequest(params.username, Number(params.keyId))
    )
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

it.each([false, undefined])(
  'allows entity actions without requests when the flag is %s',
  async (flag) => {
    mocks.entityChecksEnabled = flag;
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferenceApiKeyEntityPermissions(41),
      { wrapper }
    );
    expect(result.current.isChecking).toBe(false);
    expect(result.current.can('view_inference_api_key')).toBe(true);
    expect(result.current.can('update_inference_api_key')).toBe(true);
    expect(result.current.can('revoke_inference_api_key')).toBe(true);
    expect(result.current.can('delete_inference_api_key')).toBe(true);
    expect(result.current.can('create_inference_api_key')).toBe(false);
    expect(result.current.can('create_playground_inference_api_key')).toBe(
      false
    );
    await result.current.refetch();
    expect(entityRequest).not.toHaveBeenCalled();
  }
);

it('switches between backend-only authorization and Core checks when the flag changes', async () => {
  mocks.entityChecksEnabled = false;
  const { wrapper } = setup();
  const { result, rerender } = renderHook(
    () => useInferenceApiKeyEntityPermissions(41),
    { wrapper }
  );

  expect(result.current.can('update_inference_api_key')).toBe(true);
  expect(entityRequest).not.toHaveBeenCalled();

  mocks.entityChecksEnabled = true;
  rerender();
  expect(result.current.can('update_inference_api_key')).toBe(false);
  await waitFor(() => expect(result.current.isChecking).toBe(false));
  expect(result.current.can('update_inference_api_key')).toBe(false);
  expect(entityRequest).toHaveBeenCalledTimes(1);

  mocks.entityChecksEnabled = false;
  rerender();
  expect(result.current.can('update_inference_api_key')).toBe(true);
  await result.current.refetch();
  expect(entityRequest).toHaveBeenCalledTimes(1);
});

it('isolates effective permissions by key for restricted users', async () => {
  entityRequest.mockImplementation((_username, keyId) =>
    HttpResponse.json(
      keyId === 41
        ? ['view_inference_api_key', 'update_inference_api_key']
        : ['view_inference_api_key']
    )
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      first: useInferenceApiKeyEntityPermissions(41),
      second: useInferenceApiKeyEntityPermissions(42),
    }),
    { wrapper }
  );

  await waitFor(() => expect(result.current.first.isChecking).toBe(false));
  await waitFor(() => expect(result.current.second.isChecking).toBe(false));
  expect(result.current.first.can('update_inference_api_key')).toBe(true);
  expect(result.current.second.can('update_inference_api_key')).toBe(false);
  expect(result.current.second.can('view_inference_api_key')).toBe(true);
  expect(entityRequest).toHaveBeenCalledWith(mocks.username, 41);
  expect(entityRequest).toHaveBeenCalledWith(mocks.username, 42);
});

it.each(['username', 'restriction'])(
  'does not reuse cached account or entity grants after the %s changes',
  async (context) => {
    mocks.profile.restricted = context !== 'restriction';
    accountRequest.mockImplementationOnce(() =>
      HttpResponse.json(['create_inference_api_key'])
    );
    if (context === 'username') {
      entityRequest.mockImplementationOnce(() =>
        HttpResponse.json(['update_inference_api_key'])
      );
    }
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
      username: context === 'username' ? 'another-user' : mocks.username,
      restricted: true,
    };
    // Identity changes must clear Core's shared profile cache, as CUI
    // logout and account-switch flows do.
    clearProfileCache();
    rerender();

    expect(result.current.account.can('create_inference_api_key')).toBe(false);
    expect(result.current.entity.can('update_inference_api_key')).toBe(false);
    await waitFor(() => expect(result.current.account.isChecking).toBe(false));
    await waitFor(() => expect(result.current.entity.isChecking).toBe(false));
    expect(result.current.account.can('create_inference_api_key')).toBe(false);
    expect(result.current.entity.can('update_inference_api_key')).toBe(false);
    expect(accountRequest).toHaveBeenCalledTimes(2);
    expect(entityRequest).toHaveBeenCalledTimes(
      context === 'restriction' ? 1 : 2
    );
  }
);

it('shares a single entity request between consumers of the same key', async () => {
  entityRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      first: useInferenceApiKeyEntityPermissions(41),
      second: useInferenceApiKeyEntityPermissions(41),
    }),
    { wrapper }
  );

  await waitFor(() =>
    expect(result.current.first.can('view_inference_api_key')).toBe(true)
  );
  expect(result.current.second.can('view_inference_api_key')).toBe(true);
  expect(entityRequest).toHaveBeenCalledTimes(1);
});

it('allows unrestricted entity actions without an entity request once Core resolves the profile', async () => {
  mocks.profile.restricted = false;
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });

  expect(result.current.can('view_inference_api_key')).toBe(false);
  await waitFor(() => expect(result.current.isChecking).toBe(false));
  expect(result.current.can('view_inference_api_key')).toBe(true);
  expect(result.current.can('update_inference_api_key')).toBe(true);
  expect(result.current.can('revoke_inference_api_key')).toBe(true);
  expect(result.current.can('delete_inference_api_key')).toBe(true);
  expect(result.current.can('create_inference_api_key')).toBe(false);
  expect(entityRequest).not.toHaveBeenCalled();
});

it('accepts all four backend entity-admin permissions without authorizing account actions', async () => {
  entityRequest.mockImplementation(() =>
    HttpResponse.json([
      'delete_inference_api_key',
      'revoke_inference_api_key',
      'update_inference_api_key',
      'view_inference_api_key',
    ])
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => useInferenceApiKeyEntityPermissions(115),
    {
      wrapper,
    }
  );

  await waitFor(() => expect(result.current.isChecking).toBe(false));
  expect(result.current.can('delete_inference_api_key')).toBe(true);
  expect(result.current.can('revoke_inference_api_key')).toBe(true);
  expect(result.current.can('update_inference_api_key')).toBe(true);
  expect(result.current.can('view_inference_api_key')).toBe(true);
  expect(result.current.can('create_inference_api_key')).toBe(false);
  expect(result.current.can('create_playground_inference_api_key')).toBe(false);
});

it('does not request or retry permissions for missing or disabled entities', async () => {
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      missing: useInferenceApiKeyEntityPermissions(undefined),
      disabled: useInferenceApiKeyEntityPermissions(41, false),
    }),
    { wrapper }
  );

  expect(result.current.missing.can('view_inference_api_key')).toBe(false);
  expect(result.current.disabled.can('update_inference_api_key')).toBe(false);
  await result.current.missing.refetch();
  await result.current.disabled.refetch();
  expect(entityRequest).not.toHaveBeenCalled();
});

it.each([true, false])(
  'retains the cached entity decision when a refetch fails: %s',
  async (allowed) => {
    entityRequest.mockImplementationOnce(() =>
      HttpResponse.json(
        allowed ? ['view_inference_api_key', 'update_inference_api_key'] : []
      )
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferenceApiKeyEntityPermissions(41),
      {
        wrapper,
      }
    );
    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(result.current.can('update_inference_api_key')).toBe(allowed);
    entityRequest.mockImplementation(permissionFailure);

    await act(async () => {
      await result.current.refetch();
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.can('view_inference_api_key')).toBe(allowed);
    expect(result.current.can('update_inference_api_key')).toBe(allowed);

    entityRequest.mockImplementation(() => HttpResponse.json([]));
    await act(async () => {
      await result.current.refetch();
    });
    await waitFor(() => {
      expect(result.current.isError).toBe(false);
      expect(result.current.can('view_inference_api_key')).toBe(false);
      expect(result.current.can('update_inference_api_key')).toBe(false);
    });
  }
);

it('retains a previously allowed account operation when refetch fails', async () => {
  accountRequest.mockImplementation(() =>
    HttpResponse.json(['create_inference_api_key'])
  );
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceAccountPermissions(), {
    wrapper,
  });
  await waitFor(() =>
    expect(result.current.can('create_inference_api_key')).toBe(true)
  );
  accountRequest.mockImplementation(permissionFailure);

  await act(async () => {
    await result.current.refetch();
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.can('create_inference_api_key')).toBe(true);
});

it('uses effective account and entity view permissions without allowing mutations', async () => {
  accountRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
  entityRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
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
  expect(result.current.account.can('view_inference_api_key')).toBe(true);
  expect(result.current.account.can('create_inference_api_key')).toBe(false);
  expect(
    result.current.account.can('create_playground_inference_api_key')
  ).toBe(false);
  expect(result.current.entity.can('view_inference_api_key')).toBe(true);
  expect(result.current.entity.can('update_inference_api_key')).toBe(false);
  expect(result.current.entity.can('revoke_inference_api_key')).toBe(false);
  expect(result.current.entity.can('delete_inference_api_key')).toBe(false);
});

it('allows entity-only viewing when account view is absent', async () => {
  entityRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      account: useInferenceAccountPermissions(),
      entity: useInferenceApiKeyEntityPermissions(41),
    }),
    { wrapper }
  );

  await waitFor(() =>
    expect(result.current.entity.can('view_inference_api_key')).toBe(true)
  );
  await waitFor(() => expect(result.current.account.isChecking).toBe(false));
  expect(result.current.account.can('view_inference_api_key')).toBe(false);
});

it('does not use account view to bypass a missing entity permission', async () => {
  accountRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
  const { wrapper } = setup();
  const { result } = renderHook(
    () => ({
      account: useInferenceAccountPermissions(),
      entity: useInferenceApiKeyEntityPermissions(41),
    }),
    { wrapper }
  );

  await waitFor(() =>
    expect(result.current.account.can('view_inference_api_key')).toBe(true)
  );
  await waitFor(() => expect(result.current.entity.isChecking).toBe(false));
  expect(result.current.entity.can('view_inference_api_key')).toBe(false);
});

it('does not couple account lookup errors to a successful entity check', async () => {
  accountRequest.mockImplementation(permissionFailure);
  entityRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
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

it('fails closed on entity lookup errors for a restricted user', async () => {
  entityRequest.mockImplementation(permissionFailure);
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.can('view_inference_api_key')).toBe(false);
  expect(result.current.can('update_inference_api_key')).toBe(false);
});

it('turns malformed payloads into a recoverable query error instead of a render crash', async () => {
  entityRequest.mockImplementationOnce(() =>
    HttpResponse.json({ data: ['view_inference_api_key'] })
  );
  const { wrapper } = setup();
  const { result } = renderHook(() => useInferenceApiKeyEntityPermissions(41), {
    wrapper,
  });

  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.can('view_inference_api_key')).toBe(false);
  entityRequest.mockImplementation(() =>
    HttpResponse.json(['view_inference_api_key'])
  );
  await act(async () => {
    await result.current.refetch();
  });
  await waitFor(() =>
    expect(result.current.can('view_inference_api_key')).toBe(true)
  );
});
