import {
  useAllQuotasQuery,
  useInferenceQuotaUsageQuery,
  useInferenceUsageCreditsSummaryQuery,
  useQuotaUsageQueries,
} from '@linode/queries';
import * as React from 'react';

import { useAccountPermissions } from 'src/features/Account/permissions/useAccountPermissions';
import { useIsQuotasIamEnabled } from 'src/features/Account/permissions/useIsQuotasIamEnabled';
import { useFlags } from 'src/hooks/useFlags';

import type {
  APIError,
  Filter,
  InferenceQuotaUsage,
  InferenceUsageCredits,
  ObjectStorageQuotaType,
  QuotaUsage,
  ServerlessInferenceQuota,
} from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';
import type {
  QuotaScope,
  QuotaScopeDefinition,
  QuotaService,
  ScopeValueType,
} from 'src/features/Account/Quotas/quotaServices';
import type { QuotaWithUsage } from 'src/features/Account/Quotas/utils';

interface QuotasWithUsageQueryProps {
  enabled: boolean;
  quotaTypes?: ObjectStorageQuotaType[];
  scope: QuotaScope;
  scopeValue: ScopeValueType;
  service: QuotaService;
}

interface QuotasWithUsageQueryResult {
  data: QuotaWithUsage[];
  error: null | string;
  isError: boolean;
  isFetching: boolean;
}

// Quota ID of the account's overall Serverless Inference IU quota.
const SERVERLESS_INFERENCE_QUOTA_ID = 'inference-limits-total';

// Serverless Inference has no quota endpoints yet, so either the quota usage
// endpoint (when `useQuotaApi` is enabled) or the legacy credits endpoint is
// used to stand in as a single quota.
const getServerlessInferenceQuota = (
  useQuotaApi: boolean,
  data: InferenceQuotaUsage | InferenceUsageCredits
): QuotaWithUsage => {
  const quotaLimit = useQuotaApi
    ? (data as InferenceQuotaUsage).limit
    : (data as InferenceUsageCredits).max_credits;
  const usage = useQuotaApi
    ? (data as InferenceQuotaUsage).usage
    : (data as InferenceUsageCredits).used_credits;

  const quota: ServerlessInferenceQuota = {
    description:
      'Current total Serverless Inference IUs capacity per account, across all regions',
    has_usage: true,
    quota_id: SERVERLESS_INFERENCE_QUOTA_ID,
    quota_limit: quotaLimit,
    quota_name: 'Serverless Inference IUs',
    quota_type: 'total',
    resource_metric: 'inference unit',
  };

  return {
    fetchingUsageFailed: false,
    hasUsage: true,
    isFetchingUsage: false,
    quota,
    usage,
    usageFetchErrorMessage: null,
    usageLink: null,
  };
};

export const useQuotasWithUsageQuery = ({
  service,
  scope,
  scopeValue,
  enabled = true,
  quotaTypes,
}: QuotasWithUsageQueryProps): QuotasWithUsageQueryResult => {
  const { inferenceQuota } = useFlags();
  const isServerlessInference = service.type === 'serverlessInference';
  const useQuotaApi = Boolean(inferenceQuota) && isServerlessInference;

  const quotaUsageQuery = useInferenceQuotaUsageQuery(
    SERVERLESS_INFERENCE_QUOTA_ID,
    enabled && useQuotaApi
  );
  const creditsQuery = useInferenceUsageCreditsSummaryQuery(
    enabled && isServerlessInference && !useQuotaApi
  );

  const { isQuotasIamEnabled } = useIsQuotasIamEnabled();
  const usagePermission = service.quotaUsagePermission;
  const { data: permissions } = useAccountPermissions(
    'account',
    usagePermission ? [usagePermission] : [],
    undefined,
    isQuotasIamEnabled && Boolean(usagePermission)
  );
  const canViewUsage =
    !isQuotasIamEnabled || !usagePermission || permissions[usagePermission];

  // The provided scope should always be supported by the provided service, but just
  // for the sake of error handling, fallback to a default scope if it's not
  const scopeDefinition: QuotaScopeDefinition = service.scopes[scope] ?? {
    quotaCollection: 'quotas',
  };

  const apiFilter: Filter = React.useMemo(() => {
    return scopeDefinition?.apiFilterFunction?.(scopeValue) ?? {};
  }, [scopeDefinition, scopeValue]);

  const {
    data: quotas,
    error: quotasError,
    isFetching: isFetchingQuotas,
    isError: isQuotasFetchError,
  } = useAllQuotasQuery(
    service.type,
    scopeDefinition.quotaCollection,
    apiFilter,
    enabled && !isServerlessInference
  );

  // For each quota providing usage, fetch the usage in parallel
  const quotaIdsOfInterest = React.useMemo(
    () =>
      quotas
        ?.filter((quota) => ('has_usage' in quota ? quota.has_usage : true))
        .filter((quota) => {
          if (quotaTypes) {
            return quotaTypes.some((quotaType) =>
              quota.quota_id.startsWith(quotaType)
            );
          }
          return true;
        })
        .map((quota) => quota.quota_id) ?? [],
    [quotas]
  );

  const quotaUsageQueries = useQuotaUsageQueries(
    service.type,
    scopeDefinition.quotaCollection,
    quotaIdsOfInterest,
    enabled && canViewUsage
  );

  const usageQueryByQuotaId = React.useMemo(() => {
    const map = new Map<string, UseQueryResult<QuotaUsage, APIError[]>>();
    quotaIdsOfInterest.forEach((quotaId, i) => {
      const usageQuery = quotaUsageQueries[i];
      if (usageQuery) {
        map.set(quotaId, usageQuery);
      }
    });
    return map;
  }, [quotaIdsOfInterest, quotaUsageQueries]);

  // calculate the fingerprint of the usage queries to use as a dependency for the quotasWithUsage memo.
  const usageQueriesFingerprint = quotaUsageQueries
    .map((query) => `${query.data?.usage ?? ''}&${query.isError ? 1 : 0}`)
    .join('|');

  const quotasWithUsage: QuotaWithUsage[] = React.useMemo(
    () =>
      quotas
        ?.filter((quota) =>
          scopeDefinition.visibilityFilterFunction
            ? scopeDefinition.visibilityFilterFunction(quota)
            : true
        )
        .map((quota) => {
          const quotaUsageQuery = usageQueryByQuotaId.get(quota.quota_id);
          const transformedQuota = scopeDefinition.transformFunction
            ? scopeDefinition.transformFunction(quota)
            : quota;
          return {
            quota: transformedQuota,
            hasUsage: Boolean(quotaUsageQuery),
            usage: quotaUsageQuery?.data?.usage ?? null,
            usageLink: scopeDefinition.usageLinkFunction
              ? scopeDefinition.usageLinkFunction(quota)
              : null,
            isFetchingUsage: quotaUsageQuery?.isFetching ?? false,
            fetchingUsageFailed: quotaUsageQuery?.isError ?? false,
            usageFetchErrorMessage: quotaUsageQuery?.error?.[0]?.reason ?? null,
          };
        }) ?? [],
    [quotas, scopeDefinition, usageQueryByQuotaId, usageQueriesFingerprint]
  );

  if (isServerlessInference) {
    if (useQuotaApi) {
      return {
        data: quotaUsageQuery.data
          ? [getServerlessInferenceQuota(true, quotaUsageQuery.data)]
          : [],
        error: quotaUsageQuery.error?.[0]?.reason ?? null,
        isError: quotaUsageQuery.isError,
        isFetching: quotaUsageQuery.isFetching,
      };
    }

    return {
      data: creditsQuery.data
        ? [getServerlessInferenceQuota(false, creditsQuery.data)]
        : [],
      error: creditsQuery.error?.[0]?.reason ?? null,
      isError: creditsQuery.isError,
      isFetching: creditsQuery.isFetching,
    };
  }

  return {
    data: quotasWithUsage,
    error: quotasError?.[0]?.reason ?? null,
    isFetching: isFetchingQuotas,
    isError: isQuotasFetchError,
  };
};
