/** Account permissions checked by the Images UI. */
export const IMAGE_ACCOUNT_PERMISSIONS = [
  'create_image',
  'upload_image',
  'create_linode',
  'is_account_admin',
] as const;

/** Image entity permissions checked by the Images UI. */
export const IMAGE_ENTITY_PERMISSIONS = [
  'update_image',
  'delete_image',
  'replicate_image',
] as const;

/** Linode permissions checked while listing Linodes to capture or rebuild from. */
export const IMAGE_LINODE_PERMISSIONS = [
  'update_linode',
  'rebuild_linode',
] as const;

export type ImageAccountPermission = (typeof IMAGE_ACCOUNT_PERMISSIONS)[number];
export type ImageEntityPermission = (typeof IMAGE_ENTITY_PERMISSIONS)[number];
export type ImageLinodePermission = (typeof IMAGE_LINODE_PERMISSIONS)[number];

export type ImageAccessType = 'account' | 'image' | 'linode';

export type ImagePermission =
  | ImageAccountPermission
  | ImageEntityPermission
  | ImageLinodePermission;
