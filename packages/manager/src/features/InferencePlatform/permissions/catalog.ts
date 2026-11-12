export const INFERENCE_ACCOUNT_PERMISSIONS = [
  'create_inference_api_key',
  'create_playground_inference_api_key',
  'view_inference_api_key',
] as const;

export const INFERENCE_ENTITY_PERMISSIONS = [
  'view_inference_api_key',
  'update_inference_api_key',
  'revoke_inference_api_key',
  'delete_inference_api_key',
] as const;

export type InferenceAccountPermission =
  (typeof INFERENCE_ACCOUNT_PERMISSIONS)[number];

export type InferenceEntityPermission =
  (typeof INFERENCE_ENTITY_PERMISSIONS)[number];

export type InferencePermission =
  | InferenceAccountPermission
  | InferenceEntityPermission;

export type InferenceAccessType = 'account' | 'inference_api_key';
