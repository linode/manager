import { useAccountSettings, useProfile } from '@linode/queries';
import { useMemo } from 'react';

import { useAccountPermissions } from 'src/features/Account/permissions/useAccountPermissions';
import { useIsQuotasIamEnabled } from 'src/features/Account/permissions/useIsQuotasIamEnabled';
import {
  objectStorageQuotaService,
  serverlessInferenceQuotaService,
  volumesQuotaService,
} from 'src/features/Account/Quotas/quotaServices';
import { useIsInferencePlatformEnabled } from 'src/features/InferencePlatform/utils';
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
  const { blockStorageQuotas, inference2026LA } = useFlags();
  const { isLoading: isLoadingMode, isQuotasIamEnabled } =
    useIsQuotasIamEnabled();
  // Covers the `inferencePlatform` flag plus the account's "AI Inference"
  // capability, matching the gate on the Inference Platform routes.
  // `isLoading` covers the restricted-user models probe, so we don't report
  // the service as unavailable (and drop a deep-linked selection) before
  // eligibility has resolved.
  const {
    isInferencePlatformEnabled,
    isLoading: isLoadingInferenceEligibility,
  } = useIsInferencePlatformEnabled();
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

    if (isInferencePlatformEnabled && inference2026LA) {
      quotaServices.push(serverlessInferenceQuotaService);
    }

    return quotaServices;
  }, [
    blockStorageQuotas,
    inference2026LA,
    isInferencePlatformEnabled,
    profile,
    accountSettings,
  ]);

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
        (inference2026LA && isLoadingInferenceEligibility) ||
        (isQuotasIamEnabled && isLoadingPermissions)
    ),
    restrictedServices,
  };
};
