import { useQuery } from '@tanstack/react-query';

import { entityTransferPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Entity Transfers client. */
export const useEntityTransferPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => entityTransferPermissions.getPermissionMode(),
    queryKey: ['entity-transfer-permission-mode'],
    staleTime: Infinity,
  });
