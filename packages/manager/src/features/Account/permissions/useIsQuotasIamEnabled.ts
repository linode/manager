import { useFlags } from 'src/hooks/useFlags';

import { useAccountPermissionMode } from './useAccountPermissionMode';

/**
 * Whether Quotas IAM RBAC is active for permission checks.
 * Requires the Quotas product flag and the Account client resolving to IAM mode.
 */
export const useIsQuotasIamEnabled = () => {
  const { iamQuotas } = useFlags();
  const { data: mode, isLoading } = useAccountPermissionMode(
    Boolean(iamQuotas)
  );

  return {
    isLoading,
    isQuotasIamEnabled: Boolean(iamQuotas) && mode === 'iam',
  };
};
