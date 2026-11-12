import { apiKeyFactory } from 'src/factories/inferencePlatform';

import type { InferenceEntityPermission } from 'src/features/InferencePlatform/permissions/catalog';

export const mockInferenceEntityAdminPermissions: InferenceEntityPermission[] =
  [
    'view_inference_api_key',
    'update_inference_api_key',
    'revoke_inference_api_key',
    'delete_inference_api_key',
  ];

const entityPermissionCases: {
  label: string;
  permissions: InferenceEntityPermission[];
}[] = [
  { label: 'No access', permissions: [] },
  { label: 'Viewer', permissions: ['view_inference_api_key'] },
  {
    label: 'Contributor',
    permissions: ['view_inference_api_key', 'update_inference_api_key'],
  },
  { label: 'Admin', permissions: mockInferenceEntityAdminPermissions },
];

export const mockInferenceApiKeyPermissionCases = entityPermissionCases.map(
  ({ label, permissions }, index) => {
    const id = 106 + index;

    return {
      apiKey: apiKeyFactory.build({
        description: `Entity permissions: ${permissions.join(', ') || 'none'}`,
        id,
        key: '[REDACTED]',
        key_prefix: `sk-aka-permissions-${id}`,
        label: `Permissions: ${label}`,
      }),
      permissions,
    };
  }
);
