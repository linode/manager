import { useQuery } from '@tanstack/react-query';

import { firewallPermissions } from './client';

import type { PermissionMode } from '@akamai/compute-ui-core/iam';

/** Session-cached permission mode (IAM vs grants) for the Firewalls client. */
export const useFirewallPermissionMode = (enabled = true) =>
  useQuery<PermissionMode>({
    enabled,
    queryFn: () => firewallPermissions.getPermissionMode(),
    queryKey: ['firewall-permission-mode'],
    staleTime: Infinity,
  });
