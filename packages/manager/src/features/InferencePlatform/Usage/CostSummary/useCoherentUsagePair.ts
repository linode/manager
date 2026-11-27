import { useInferenceUsageQuery } from '@linode/queries';
import React from 'react';

import type { InferenceUsage, InferenceUsageRequest } from '@linode/api-v4';

interface UsagePair {
  iuUsage?: InferenceUsage;
  tokenUsage?: InferenceUsage;
}

/**
 * Fetches token and inference-unit usage for the same request and returns
 * them only as a matching pair.
 *
 * The usage queries use `keepPreviousData`, so after the request changes
 * (grouping, date range) one response can already be for the new request
 * while the other is still placeholder data for the old one. Pairing those
 * would mix groupings - e.g. API key token rows with model-grouped IUs,
 * showing $0.00 costs. While either response is placeholder data, this keeps
 * returning the last pair where both responses matched the same request.
 */
export const useCoherentUsagePair = (usageRequest: InferenceUsageRequest) => {
  const tokenQuery = useInferenceUsageQuery(usageRequest, true, false);
  const iuQuery = useInferenceUsageQuery(
    { ...usageRequest, resource_metric: 'inference unit' },
    true,
    false
  );

  const isCoherent =
    !tokenQuery.isPlaceholderData && !iuQuery.isPlaceholderData;

  const [lastCoherentPair, setLastCoherentPair] = React.useState<UsagePair>({});

  React.useEffect(() => {
    if (isCoherent) {
      setLastCoherentPair({
        iuUsage: iuQuery.data,
        tokenUsage: tokenQuery.data,
      });
    }
  }, [isCoherent, iuQuery.data, tokenQuery.data]);

  const pair: UsagePair = isCoherent
    ? { iuUsage: iuQuery.data, tokenUsage: tokenQuery.data }
    : lastCoherentPair;

  return {
    ...pair,
    isError: tokenQuery.isError || iuQuery.isError,
    isLoading: tokenQuery.isLoading || iuQuery.isLoading,
  };
};
