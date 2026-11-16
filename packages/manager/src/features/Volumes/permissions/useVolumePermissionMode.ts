import { useQuery } from '@tanstack/react-query';

import { volumePermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Volumes client. */
export const useVolumePermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => volumePermissions.getPermissionMode(),
    queryKey: ['volume-permission-mode'],
    staleTime: Infinity,
  });
