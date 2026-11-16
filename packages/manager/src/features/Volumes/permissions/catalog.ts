/** Account permissions checked by the Volumes UI. */
export const VOLUME_ACCOUNT_PERMISSIONS = [
  'create_volume',
  'is_account_admin',
] as const;

/** Volume entity permissions checked by the Volumes UI. */
export const VOLUME_ENTITY_PERMISSIONS = [
  'attach_volume',
  'clone_volume',
  'delete_volume',
  'detach_volume',
  'resize_volume',
  'update_volume',
  'view_volume',
] as const;

/** Linode permission checked while attaching or detaching a volume. */
export const VOLUME_LINODE_PERMISSIONS = ['update_linode'] as const;

export type VolumeAccountPermission =
  (typeof VOLUME_ACCOUNT_PERMISSIONS)[number];
export type VolumeEntityPermission = (typeof VOLUME_ENTITY_PERMISSIONS)[number];
export type VolumeLinodePermission = (typeof VOLUME_LINODE_PERMISSIONS)[number];

export type VolumeAccessType = 'account' | 'linode' | 'volume';

export type VolumePermission =
  | VolumeAccountPermission
  | VolumeEntityPermission
  | VolumeLinodePermission;
