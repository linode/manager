import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  INFERENCE_ACCOUNT_PERMISSIONS,
  INFERENCE_ENTITY_PERMISSIONS,
} from './catalog';

vi.mock('@akamai/compute-ui-core/iam', () => ({
  createPermissionClient: vi.fn(() => ({ checkPermissions: vi.fn() })),
}));

it('configures the permission client with the catalog for each scope', async () => {
  await import('./client');

  expect(createPermissionClient).toHaveBeenCalledExactlyOnceWith({
    permissions: {
      account: INFERENCE_ACCOUNT_PERMISSIONS,
      inference_api_key: INFERENCE_ENTITY_PERMISSIONS,
    },
  });
});
