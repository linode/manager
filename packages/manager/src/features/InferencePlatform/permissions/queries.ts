import { queryOptions } from '@tanstack/react-query';

import {
  INFERENCE_ACCOUNT_PERMISSIONS,
  INFERENCE_ENTITY_PERMISSIONS,
} from './catalog';
import { inferencePermissions } from './client';

export const inferencePermissionQueries = {
  account: (username: string, restricted: boolean | undefined) =>
    queryOptions({
      queryKey: ['inference-permissions', username, restricted, 'account'],
      queryFn: () =>
        inferencePermissions.checkPermissions(
          'account',
          INFERENCE_ACCOUNT_PERMISSIONS,
          undefined,
          { mode: 'iam' }
        ),
    }),
  apiKey: (username: string, restricted: boolean | undefined, keyId: number) =>
    queryOptions({
      queryKey: [
        'inference-permissions',
        username,
        restricted,
        'inference_api_key',
        keyId,
      ],
      queryFn: () =>
        inferencePermissions.checkPermissions(
          'inference_api_key',
          INFERENCE_ENTITY_PERMISSIONS,
          keyId,
          { mode: 'iam' }
        ),
    }),
};
