/** Account permissions checked by the Entity Transfers UI. */
export const ENTITY_TRANSFER_ACCOUNT_PERMISSIONS = [
  'accept_service_transfer',
  'cancel_service_transfer',
  'create_service_transfer',
] as const;

export type EntityTransferPermission =
  (typeof ENTITY_TRANSFER_ACCOUNT_PERMISSIONS)[number];

export type EntityTransferAccessType = 'account';
