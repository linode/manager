/** Account permissions checked by the NodeBalancers UI. */
export const NODEBALANCER_ACCOUNT_PERMISSIONS = [
  'create_firewall',
  'create_nodebalancer',
] as const;

/** NodeBalancer entity permissions checked by the NodeBalancers UI. */
export const NODEBALANCER_ENTITY_PERMISSIONS = [
  'create_nodebalancer_config',
  'delete_nodebalancer',
  'update_nodebalancer',
] as const;

/** Firewall permissions checked while unassigning a firewall from a NodeBalancer. */
export const NODEBALANCER_FIREWALL_PERMISSIONS = [
  'delete_firewall_device',
] as const;

export type NodeBalancerAccountPermission =
  (typeof NODEBALANCER_ACCOUNT_PERMISSIONS)[number];
export type NodeBalancerEntityPermission =
  (typeof NODEBALANCER_ENTITY_PERMISSIONS)[number];
export type NodeBalancerFirewallPermission =
  (typeof NODEBALANCER_FIREWALL_PERMISSIONS)[number];

export type NodeBalancerAccessType = 'account' | 'firewall' | 'nodebalancer';

export type NodeBalancerPermission =
  | NodeBalancerAccountPermission
  | NodeBalancerEntityPermission
  | NodeBalancerFirewallPermission;
