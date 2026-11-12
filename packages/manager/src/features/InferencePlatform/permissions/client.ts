import { createPermissionClient } from '@akamai/compute-ui-core/iam';

import {
  INFERENCE_ACCOUNT_PERMISSIONS,
  INFERENCE_ENTITY_PERMISSIONS,
} from './catalog';

import type { InferenceAccessType, InferencePermission } from './catalog';

export const inferencePermissions = createPermissionClient<
  InferenceAccessType,
  InferencePermission
>({
  permissions: {
    account: INFERENCE_ACCOUNT_PERMISSIONS,
    inference_api_key: INFERENCE_ENTITY_PERMISSIONS,
  },
});
