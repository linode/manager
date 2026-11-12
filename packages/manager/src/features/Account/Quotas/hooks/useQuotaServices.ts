import { useAccountSettings, useProfile } from '@linode/queries';
import { useMemo } from 'react';

import { useAccountPermissions } from 'src/features/Account/permissions/useAccountPermissions';
import { useIsQuotasIamEnabled } from 'src/features/Account/permissions/useIsQuotasIamEnabled';
import {
  objectStorageQuotaService,
  volumesQuotaService,
} from 'src/features/Account/Quotas/quotaServices';
import { useFlags } from 'src/hooks/useFlags';

import type { AccountPermission } from 'src/features/Account/permissions/catalog';
import type { QuotaService } from 'src/features/Account/Quotas/quotaServices';

export interface UseQuotaServicesResult {
  data: null | QuotaService[];
  isFetching: boolean;
  /** Services hidden from `data` due to missing IAM permissions. */
  restrictedServices: QuotaService[];
}

export const useQuotaServices = (): UseQuotaServicesResult => {
  const { blockStorageQuotas } = useFlags();
  const { isLoading: isLoadingMode, isQuotasIamEnabled } =
    useIsQuotasIamEnabled();
  const { data: profile, isFetching: isFetchingProfile } = useProfile();
  const { data: accountSettings, isFetching: isFetchingAccountSettings } =
    useAccountSettings();

  // Services available before any IAM permission filtering is applied.
  const quotaServices = useMemo(() => {
    const quotaServices: QuotaService[] = [];

    if (
      profile &&
      !profile.restricted &&
      accountSettings?.object_storage === 'active'
    ) {
      quotaServices.push(objectStorageQuotaService());
    }

    if (blockStorageQuotas) {
      quotaServices.push(volumesQuotaService);
    }

    return quotaServices;
  }, [blockStorageQuotas, profile, accountSettings]);

  const permissionsToCheck = quotaServices
    .map((service) => service.quotaPermission)
    .filter((permission): permission is AccountPermission =>
      Boolean(permission)
    );

  // Only enforce permission checks once Quotas IAM RBAC is active;
  // otherwise preserve the existing flag-only behavior.
  const { data: permissions, isLoading: isLoadingPermissions } =
    useAccountPermissions(
      'account',
      permissionsToCheck,
      undefined,
      isQuotasIamEnabled
    );

  const { result, restrictedServices } = useMemo(() => {
    const restrictedServices: QuotaService[] = [];

    const result = quotaServices.filter((service) => {
      if (!isQuotasIamEnabled || !service.quotaPermission) {
        return true;
      }
      const hasPermission = permissions[service.quotaPermission];
      if (!hasPermission) {
        restrictedServices.push(service);
      }
      return hasPermission;
    });

    return { result, restrictedServices };
  }, [quotaServices, isQuotasIamEnabled, permissions]);

  return {
    data: result,
    isFetching: Boolean(
      isFetchingProfile ||
        isFetchingAccountSettings ||
        isLoadingMode ||
        (isQuotasIamEnabled && isLoadingPermissions)
    ),
    restrictedServices,
  };
};
