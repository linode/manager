import { computeUiCoreApi } from '@akamai/compute-ui-core/api';
import { clearProfileCache } from '@akamai/compute-ui-core/profile';
import { profileFactory } from '@linode/utilities';
import { http, HttpResponse } from 'msw';

import { server } from 'src/mocks/testServer';

import {
  INFERENCE_ACCOUNT_PERMISSIONS,
  INFERENCE_ENTITY_PERMISSIONS,
} from './catalog';
import { inferencePermissions } from './client';

import type {
  InferenceAccountPermission,
  InferenceEntityPermission,
} from './catalog';

const username = 'permission-user';
let restricted = true;
let accountPermissions: InferenceAccountPermission[];
let entityPermissions: InferenceEntityPermission[];
const accountRequest = vi.fn();
const entityRequest = vi.fn();
const legacyRequest = vi.fn();
const probeRequest = vi.fn();
const entityPermissionEndpoint =
  '*/v4beta/iam/users/:username/permissions/inference_api_key/:keyId';

beforeEach(() => {
  vi.clearAllMocks();
  clearProfileCache();
  restricted = true;
  accountPermissions = [];
  entityPermissions = [];
  computeUiCoreApi.configure({ prefixUrl: 'https://api.example.test/v4' });
  server.use(
    http.get('*/v4/profile', () =>
      HttpResponse.json(profileFactory.build({ username, restricted }))
    ),
    http.get(
      '*/v4beta/iam/users/:username/permissions/account',
      ({ params }) => {
        accountRequest(params);
        return HttpResponse.json(accountPermissions);
      }
    ),
    http.get(entityPermissionEndpoint, ({ params }) => {
      entityRequest(params);
      return HttpResponse.json(entityPermissions);
    }),
    http.get('*/v4/profile/grants', () => {
      legacyRequest();
      return HttpResponse.json({});
    }),
    http.get('*/v4beta/iam/role-permissions', () => {
      probeRequest();
      return HttpResponse.json({});
    })
  );
});

it('checks the account catalog explicitly without grants or a mode probe', async () => {
  accountPermissions = ['view_inference_api_key'];

  const result = await inferencePermissions.checkPermissions(
    'account',
    INFERENCE_ACCOUNT_PERMISSIONS,
    undefined,
    { mode: 'iam' }
  );

  expect(result).toEqual({
    allowed: {
      create_inference_api_key: false,
      create_playground_inference_api_key: false,
      view_inference_api_key: true,
    },
    mode: 'iam',
  });
  expect(accountRequest).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ username })
  );
  expect(entityRequest).not.toHaveBeenCalled();
  expect(legacyRequest).not.toHaveBeenCalled();
  expect(probeRequest).not.toHaveBeenCalled();
});

it('does not bypass missing account permissions for an unrestricted user', async () => {
  restricted = false;

  const result = await inferencePermissions.checkPermissions(
    'account',
    INFERENCE_ACCOUNT_PERMISSIONS,
    undefined,
    { mode: 'iam' }
  );

  expect(Object.values(result.allowed)).toEqual([false, false, false]);
  expect(accountRequest).toHaveBeenCalledTimes(1);
  expect(probeRequest).not.toHaveBeenCalled();
});

it('uses exact effective entity permissions for a restricted user', async () => {
  entityPermissions = ['view_inference_api_key'];

  const result = await inferencePermissions.checkPermissions(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    41,
    { mode: 'iam' }
  );

  expect(result.allowed).toEqual({
    view_inference_api_key: true,
    update_inference_api_key: false,
    revoke_inference_api_key: false,
    delete_inference_api_key: false,
  });
  expect(entityRequest).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ username, keyId: '41' })
  );
  expect(accountRequest).not.toHaveBeenCalled();
  expect(legacyRequest).not.toHaveBeenCalled();
  expect(probeRequest).not.toHaveBeenCalled();
});

it('grants entity permissions to an unrestricted user without an entity request', async () => {
  restricted = false;

  const result = await inferencePermissions.checkPermissions(
    'inference_api_key',
    INFERENCE_ENTITY_PERMISSIONS,
    41,
    { mode: 'iam' }
  );

  expect(Object.values(result.allowed)).toEqual([true, true, true, true]);
  expect(entityRequest).not.toHaveBeenCalled();
});

it.each([403, 404])(
  'propagates an entity HTTP %s for a restricted user without retrying',
  async (httpStatus) => {
    server.use(
      http.get(entityPermissionEndpoint, () => {
        entityRequest();
        return HttpResponse.json(
          { errors: [{ reason: 'Entity permission lookup failed' }] },
          { status: httpStatus }
        );
      })
    );

    await expect(
      inferencePermissions.checkPermissions(
        'inference_api_key',
        INFERENCE_ENTITY_PERMISSIONS,
        41,
        { mode: 'iam' }
      )
    ).rejects.toMatchObject({ status: httpStatus });
    expect(entityRequest).toHaveBeenCalledTimes(1);
  }
);

it('rejects a wrapped permission response instead of granting access', async () => {
  server.use(
    http.get(entityPermissionEndpoint, () =>
      HttpResponse.json({ data: ['update_inference_api_key'] })
    )
  );

  await expect(
    inferencePermissions.checkPermissions(
      'inference_api_key',
      INFERENCE_ENTITY_PERMISSIONS,
      41,
      { mode: 'iam' }
    )
  ).rejects.toThrow();
});

it('retains Core HTTP retries for a transient entity lookup failure', async () => {
  server.use(
    http.get(entityPermissionEndpoint, () => {
      entityRequest();
      if (entityRequest.mock.calls.length === 1) {
        return HttpResponse.json(
          { errors: [{ reason: 'Temporarily unavailable' }] },
          { status: 503 }
        );
      }
      return HttpResponse.json(['update_inference_api_key']);
    })
  );

  await expect(
    inferencePermissions.checkPermissions(
      'inference_api_key',
      INFERENCE_ENTITY_PERMISSIONS,
      41,
      { mode: 'iam' }
    )
  ).resolves.toMatchObject({
    allowed: { update_inference_api_key: true },
    mode: 'iam',
  });
  expect(entityRequest).toHaveBeenCalledTimes(2);
});
