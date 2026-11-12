import { useObjectStorageRegions } from 'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions';
import { useFlags } from 'src/hooks/useFlags';

import type { APIError } from '@linode/api-v4';

interface UseIsInfrequentAccessSupportedResult {
  errors: APIError[] | null;
  isError: boolean;
  isInfrequentAccessStorageSupported: boolean | undefined;
  isLoading: boolean;
}

/**
 * A hook that returns a boolean indicating whether Infrequent Access Storage is supported.
 * Infrequent Access Storage is supported if the feature flag is enabled and there are regions that support it.
 */
export function useIsInfrequentAccessStorageSupported(): UseIsInfrequentAccessSupportedResult {
  const { objectStorageInfrequentAccess } = useFlags();
  const infrequentAccessEnabled = objectStorageInfrequentAccess === true;

  const { objectStorageRegions, errors, isError, isLoading } =
    useObjectStorageRegions({
      enabled: infrequentAccessEnabled,
      supportedKeyClass: 'IA',
    });

  const isInfrequentAccessStorageSupported = !infrequentAccessEnabled
    ? false
    : objectStorageRegions === undefined
      ? undefined
      : objectStorageRegions.length > 0;

  return {
    errors,
    isError,
    isLoading,
    isInfrequentAccessStorageSupported,
  };
}
