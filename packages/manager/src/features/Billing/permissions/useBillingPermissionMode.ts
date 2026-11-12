import { useQuery } from '@tanstack/react-query';

import { billingPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Billing client. */
export const useBillingPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => billingPermissions.getPermissionMode(),
    queryKey: ['billing-permission-mode'],
    staleTime: Infinity,
  });
