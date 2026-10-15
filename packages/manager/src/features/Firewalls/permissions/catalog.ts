/** Account permissions checked by the Firewalls UI. */
export const FIREWALL_ACCOUNT_PERMISSIONS = ['create_firewall'] as const;

/** Firewall entity permissions checked by the Firewalls UI. */
export const FIREWALL_ENTITY_PERMISSIONS = [
  'create_firewall_device',
  'delete_firewall',
  'delete_firewall_device',
  'update_firewall',
  'update_firewall_rules',
] as const;

/** Linode permissions checked while assigning or removing a firewall device. */
export const FIREWALL_LINODE_PERMISSIONS = [
  'apply_linode_firewalls',
  'update_linode',
] as const;

/** NodeBalancer permissions checked while listing firewall devices. */
export const FIREWALL_NODEBALANCER_PERMISSIONS = [
  'update_nodebalancer',
] as const;

export type FirewallAccountPermission =
  (typeof FIREWALL_ACCOUNT_PERMISSIONS)[number];
export type FirewallEntityPermission =
  (typeof FIREWALL_ENTITY_PERMISSIONS)[number];
export type FirewallLinodePermission =
  (typeof FIREWALL_LINODE_PERMISSIONS)[number];
export type FirewallNodeBalancerPermission =
  (typeof FIREWALL_NODEBALANCER_PERMISSIONS)[number];

export type FirewallAccessType =
  | 'account'
  | 'firewall'
  | 'linode'
  | 'nodebalancer';

export type FirewallPermission =
  | FirewallAccountPermission
  | FirewallEntityPermission
  | FirewallLinodePermission
  | FirewallNodeBalancerPermission;
