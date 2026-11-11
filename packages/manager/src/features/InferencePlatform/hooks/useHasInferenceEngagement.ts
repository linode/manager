import {
  useInferenceApiKeysQuery,
  useInferenceUsageQuery,
} from '@linode/queries';

import type { InferenceUsageRequest, Params } from '@linode/api-v4';

// Shared so the Dashboard route loader can prefetch the exact same query keys.
// `page_size` must be within the API's allowed range (25-500), so request the
// smallest valid page — only the `results` count is used.
export const ENGAGEMENT_API_KEYS_PARAMS: Params = { page: 1, page_size: 25 };
export const ENGAGEMENT_USAGE_REQUEST: InferenceUsageRequest = {
  include_breakdown: false,
  include_time_series: false,
};

/**
 * Whether the account has engaged with the Inference Platform — i.e. created an
 * API key (the Model Playground auto-creates one on first use) or recorded any
 * token usage. Used to hide the Dashboard Token Usage chart until there is a
 * reason to expect data.
 */
export const useHasInferenceEngagement = (): {
  hasEngagement: boolean;
  isLoading: boolean;
} => {
  // Only the `results` count is needed, so request the smallest valid page.
  const {
    data: apiKeys,
    isError: isApiKeysError,
    isLoading: isApiKeysLoading,
  } = useInferenceApiKeysQuery(ENGAGEMENT_API_KEYS_PARAMS);

  // Summary-only payload; the full chart series is fetched by UsageSection.
  const {
    data: usage,
    isError: isUsageError,
    isLoading: isUsageLoading,
  } = useInferenceUsageQuery(ENGAGEMENT_USAGE_REQUEST);

  const hasApiKeys = (apiKeys?.results ?? 0) > 0;
  const hasUsage =
    (usage?.summary.total_requests ?? 0) > 0 ||
    (usage?.summary.total_tokens ?? 0) > 0;

  // Fail open: if either signal can't be fetched, keep the chart visible rather
  // than hiding it on a transient error.
  const hasError = isApiKeysError || isUsageError;

  return {
    hasEngagement: hasError || hasApiKeys || hasUsage,
    isLoading: isApiKeysLoading || isUsageLoading,
  };
};
