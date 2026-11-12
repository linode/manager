/** Account permissions checked by the VPC UI. */
export const VPC_ACCOUNT_PERMISSIONS = ['create_vpc'] as const;

/** VPC entity permissions checked by the VPC UI. */
export const VPC_ENTITY_PERMISSIONS = [
  'create_vpc_subnet',
  'delete_vpc',
  'update_vpc',
] as const;

/**
 * Linode permissions checked from a subnet.
 * Power actions and unassign use the Linode id. Assign lists Linodes by `update_linode`.
 */
export const VPC_LINODE_PERMISSIONS = [
  'boot_linode',
  'delete_linode',
  'reboot_linode',
  'shutdown_linode',
  'update_linode',
] as const;

export type VPCAccountPermission = (typeof VPC_ACCOUNT_PERMISSIONS)[number];
export type VPCEntityPermission = (typeof VPC_ENTITY_PERMISSIONS)[number];
export type VPCLinodePermission = (typeof VPC_LINODE_PERMISSIONS)[number];

export type VPCAccessType = 'account' | 'linode' | 'vpc';

export type VPCPermission =
  | VPCAccountPermission
  | VPCEntityPermission
  | VPCLinodePermission;

/** Linode permissions used to filter assign and unassign lists. */
export type VPCLinodeListPermission = Extract<
  VPCLinodePermission,
  'delete_linode' | 'update_linode'
>;
