import { useQuery } from '@tanstack/react-query';

import { imagePermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Images client. */
export const useImagePermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => imagePermissions.getPermissionMode(),
    queryKey: ['image-permission-mode'],
    staleTime: Infinity,
  });
