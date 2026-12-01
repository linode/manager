/** Account permissions checked by the Placement Groups UI. */
export const PLACEMENT_GROUP_ACCOUNT_PERMISSIONS = ['create_linode'] as const;

export type PlacementGroupAccessType = 'account';

export type PlacementGroupPermission =
  (typeof PLACEMENT_GROUP_ACCOUNT_PERMISSIONS)[number];
