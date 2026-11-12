import { useQuery } from '@tanstack/react-query';

import { accountPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Account client. */
export const useAccountPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => accountPermissions.getPermissionMode(),
    queryKey: ['account-permission-mode'],
    staleTime: Infinity,
  });
