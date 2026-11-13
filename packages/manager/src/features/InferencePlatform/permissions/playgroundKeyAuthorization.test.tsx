import { computeUiCoreApi } from '@akamai/compute-ui-core/api';
import { clearProfileCache } from '@akamai/compute-ui-core/profile';
import { profileFactory } from '@linode/utilities';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import React from 'react';

import { server } from 'src/mocks/testServer';

import { useInferencePlaygroundKeyAuthorization } from '../hooks/useInferenceApiKeyPermissions';
import { inferencePermissions } from './client';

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
  'allows rotation without an entity lookup when the flag is %s',
  async (flag) => {
    mocks.entityChecksEnabled = flag;
    accountRequest.mockImplementation(() =>
      HttpResponse.json(['create_playground_inference_api_key'])
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );
    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    expect(entityRequest).not.toHaveBeenCalled();
  }
);

describe('Playground rotation authorization', () => {
  beforeEach(() => {
    accountRequest.mockImplementation(() =>
      HttpResponse.json(['create_playground_inference_api_key'])
    );
  });

  it('authorizes unrestricted rotation in Core without an entity lookup', async () => {
    mocks.profile.restricted = false;
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );
    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    entityRequest.mockImplementation(permissionFailure);
    await expect(result.current.authorizeRotation(72)).resolves.toBe(true);
    expect(entityRequest).not.toHaveBeenCalled();
  });

  it('does not authorize rotation with only entity view permission', async () => {
    entityRequest.mockImplementation(() =>
      HttpResponse.json(['view_inference_api_key'])
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );

    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(115)).resolves.toBe(false);
  });

  it('uses the exact stored key ID and propagates lookup failures', async () => {
    entityRequest.mockImplementationOnce(() =>
      HttpResponse.json(['update_inference_api_key'])
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );

    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    expect(entityRequest).toHaveBeenCalledWith(mocks.username, 71);
    entityRequest.mockImplementation(permissionFailure);
    await expect(result.current.authorizeRotation(72)).rejects.toMatchObject({
      status: 403,
    });
  });

  it('rejects malformed entity responses instead of treating them as ordinary denial', async () => {
    entityRequest.mockImplementation(() =>
      HttpResponse.json({ data: ['update_inference_api_key'] })
    );
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );

    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(115)).rejects.toThrow();
  });

  it('does not add query retries around Core and permits an explicit retry', async () => {
    const checkPermissions = vi.spyOn(inferencePermissions, 'checkPermissions');
    entityRequest
      .mockImplementationOnce(permissionFailure)
      .mockImplementation(() =>
        HttpResponse.json(['update_inference_api_key'])
      );
    const { client, wrapper } = setup();
    client.setDefaultOptions({ queries: { retry: 3, retryDelay: 0 } });
    const { result } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );

    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(71)).rejects.toMatchObject({
      status: 403,
    });
    expect(
      checkPermissions.mock.calls.filter(
        ([scope]) => scope === 'inference_api_key'
      )
    ).toHaveLength(1);
    expect(entityRequest).toHaveBeenCalledTimes(1);
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    expect(entityRequest).toHaveBeenCalledTimes(2);
  });

  it('uses the current flag value for rotation without remounting', async () => {
    mocks.entityChecksEnabled = false;
    const { wrapper } = setup();
    const { result, rerender } = renderHook(
      () => useInferencePlaygroundKeyAuthorization(),
      { wrapper }
    );

    await waitFor(() => expect(result.current.canCreatePlayground).toBe(true));
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    expect(entityRequest).not.toHaveBeenCalled();

    mocks.entityChecksEnabled = true;
    rerender();
    await expect(result.current.authorizeRotation(71)).resolves.toBe(false);
    expect(entityRequest).toHaveBeenCalledTimes(1);

    mocks.entityChecksEnabled = false;
    rerender();
    await expect(result.current.authorizeRotation(71)).resolves.toBe(true);
    expect(entityRequest).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    'requires account access with entity flag=%s',
    async (flag) => {
      mocks.entityChecksEnabled = flag;
      accountRequest.mockImplementation(() => HttpResponse.json([]));
      const { wrapper } = setup();
      const { result } = renderHook(
        () => useInferencePlaygroundKeyAuthorization(),
        { wrapper }
      );

      await expect(result.current.authorizeRotation(71)).rejects.toThrow(
        'You do not have permission to use the Model Playground.'
      );
      expect(entityRequest).not.toHaveBeenCalled();
    }
  );

  it.each([true, false])(
    'rejects a missing key ID with entity flag=%s',
    async (flag) => {
      mocks.entityChecksEnabled = flag;
      const { wrapper } = setup();
      const { result } = renderHook(
        () => useInferencePlaygroundKeyAuthorization(),
        { wrapper }
      );

      await waitFor(() =>
        expect(result.current.canCreatePlayground).toBe(true)
      );
      await expect(result.current.authorizeRotation(0)).resolves.toBe(false);
      expect(entityRequest).not.toHaveBeenCalled();
    }
  );

  it.each(['username', 'restriction', 'account permission'])(
    'rejects a delayed authorization when the %s changes',
    async (context) => {
      let finishLookup: (() => void) | undefined;
      const lookupGate = new Promise<void>((resolve) => {
        finishLookup = resolve;
      });
      entityRequest.mockImplementationOnce(async () => {
        await lookupGate;
        return HttpResponse.json(['update_inference_api_key']);
      });
      const { wrapper } = setup();
      const { result, rerender } = renderHook(
        () => useInferencePlaygroundKeyAuthorization(),
        { wrapper }
      );
      await waitFor(() =>
        expect(result.current.canCreatePlayground).toBe(true)
      );
      const pendingAuthorization = expect(
        result.current.authorizeRotation(71)
      ).rejects.toThrow('Your Model Playground access has changed.');
      await waitFor(() => expect(entityRequest).toHaveBeenCalledTimes(1));

      if (context === 'username') {
        mocks.profile = { username: 'another-user', restricted: true };
      } else if (context === 'restriction') {
        mocks.profile = { username: mocks.username, restricted: false };
      } else {
        accountRequest.mockImplementation(() => HttpResponse.json([]));
        await act(async () => {
          await result.current.permissions.refetch();
        });
        await waitFor(() =>
          expect(result.current.canCreatePlayground).toBe(false)
        );
      }
      rerender();
      finishLookup?.();
      await pendingAuthorization;
    }
  );
});
