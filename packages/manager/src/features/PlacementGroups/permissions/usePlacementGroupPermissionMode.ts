import { useQuery } from '@tanstack/react-query';

import { placementGroupPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Placement Groups client. */
export const usePlacementGroupPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => placementGroupPermissions.getPermissionMode(),
    queryKey: ['placement-group-permission-mode'],
    staleTime: Infinity,
  });
