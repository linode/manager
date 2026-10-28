import { useQuery } from '@tanstack/react-query';

import { nodeBalancerPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the NodeBalancers client. */
export const useNodeBalancerPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => nodeBalancerPermissions.getPermissionMode(),
    queryKey: ['nodebalancer-permission-mode'],
    staleTime: Infinity,
  });
