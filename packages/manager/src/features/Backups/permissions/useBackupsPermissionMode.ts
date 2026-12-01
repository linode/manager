import { useQuery } from '@tanstack/react-query';

import { backupsPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Backups client. */
export const useBackupsPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => backupsPermissions.getPermissionMode(),
    queryKey: ['backups-permission-mode'],
    staleTime: Infinity,
  });
