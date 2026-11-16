import { useQuery } from '@tanstack/react-query';

import { vpcPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the VPC client. */
export const useVPCPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => vpcPermissions.getPermissionMode(),
    queryKey: ['vpc-permission-mode'],
    staleTime: Infinity,
  });
