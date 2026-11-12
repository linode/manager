import { useProfile } from '@linode/queries';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { useFlags } from 'src/hooks/useFlags';

import { INFERENCE_ENTITY_PERMISSIONS } from '../permissions/catalog';
import { inferencePermissionQueries } from '../permissions/queries';

import type { InferencePermission } from '../permissions/catalog';
import type { PermissionsCheckResult } from '@akamai/compute-ui-core/iam';

interface PermissionQuery {
  data?: PermissionsCheckResult;
  isError: boolean;
  refetch: () => Promise<unknown>;
}

/**
 * getInferencePermissionState
 *
 * Converts a permission query into access checks and user-facing permission states.
 * Enabled checks retain cached permission decisions when a refresh fails.
 *
 * @param query - The permission data, query status, and retry function.
 * @param enabled - Whether the permission check has the required context and is enabled.
 * @param unavailableReason - An explanation when permission checks are deliberately unavailable.
 * @returns Permission checks, loading and error states, an explanatory message, and a retry function.
 */
export const getInferencePermissionState = (
  query: PermissionQuery,
  enabled: boolean,
  unavailableReason?: string
) => {
  const isError = enabled && query.isError;
  const isChecking =
    !unavailableReason && (!enabled || (!query.data && !isError));
  /**
   * Determines whether the query explicitly authorizes an action.
   *
   * @param permission - The permission required by the action.
   * @returns Whether an enabled check's latest cached result allows the permission.
   */
  const can = (permission: InferencePermission) =>
    enabled && query.data?.allowed?.[permission] === true;

  return {
    can,
    isChecking,
    isError,
    reason:
      unavailableReason ??
      (isChecking
        ? 'Checking your permissions.'
        : isError
          ? 'Unable to verify your permissions. Please try again.'
          : 'You do not have permission to perform this action. Ask an account administrator for access.'),
    refetch: enabled ? query.refetch : async () => undefined,
  };
};

/**
 * useInferenceAccountPermissions
 *
 * Retrieves the current user's account permissions for Inference actions.
 *
 * @returns Account-level permission checks, query status, and retry controls.
 */
export const useInferenceAccountPermissions = () => {
  const { data: profile } = useProfile();
  const query = useQuery({
    ...inferencePermissionQueries.account(
      profile?.username ?? '',
      profile?.restricted
    ),
    enabled: Boolean(profile?.username),
  });
  return getInferencePermissionState(query, Boolean(profile?.username));
};

/**
 * useInferenceApiKeyEntityPermissions
 *
 * Retrieves permissions for an individual Inference API key when entity queries are enabled.
 * Core interprets entity permissions for both restricted and unrestricted users.
 * When the entity flag is off, actions rely on backend authorization without a frontend lookup.
 * Disabled callers never authorize entity actions or issue requests, including retries.
 * Requires a current user, a key ID, and an enabled permission check.
 *
 * @param keyId - The API key ID whose entity permissions should be checked.
 * @param enabled - Whether the entity permission check is active. Defaults to true.
 * @returns Entity-level permission checks, query status, and retry controls.
 */
export const useInferenceApiKeyEntityPermissions = (
  keyId: number | undefined,
  enabled = true
) => {
  const { inferenceApiKeyEntityPermissions = false } = useFlags();
  const { data: profile } = useProfile();
  const hasEntity = enabled && Boolean(profile?.username && keyId);
  const shouldFetch = hasEntity && inferenceApiKeyEntityPermissions;
  const query = useQuery({
    ...inferencePermissionQueries.apiKey(
      profile?.username ?? '',
      profile?.restricted,
      keyId ?? 0
    ),
    enabled: shouldFetch,
  });

  const permissions = getInferencePermissionState(query, shouldFetch);
  if (!inferenceApiKeyEntityPermissions && hasEntity) {
    return {
      ...permissions,
      can: (permission: InferencePermission) =>
        INFERENCE_ENTITY_PERMISSIONS.some(
          (entityPermission) => entityPermission === permission
        ),
      isChecking: false,
      reason: '',
    };
  }
  return permissions;
};

/**
 * useInferencePlaygroundKeyAuthorization
 *
 * Provides authorization controls for Playground key creation and rotation.
 * Keeps the latest user and account permissions available to asynchronous consumers.
 *
 * @returns A live creation-access getter and an asynchronous rotation authorization function.
 */
export const useInferencePlaygroundKeyAuthorization = () => {
  const { inferenceApiKeyEntityPermissions = false } = useFlags();
  const permissions = useInferenceAccountPermissions();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const authorizationRef = useRef({
    inferenceApiKeyEntityPermissions,
    permissions,
    username: profile?.username,
    restricted: profile?.restricted,
  });
  authorizationRef.current = {
    inferenceApiKeyEntityPermissions,
    permissions,
    username: profile?.username,
    restricted: profile?.restricted,
  };

  return {
    permissions,
    /**
     * Reads the current account permission for Playground key creation.
     *
     * @returns Whether the latest account permission state allows Playground key creation.
     */
    get canCreatePlayground() {
      return authorizationRef.current.permissions.can(
        'create_playground_inference_api_key'
      );
    },
    /**
     * Authorizes rotation of a stored Playground key for the current user.
     * Requires Playground account access and a key ID.
     * When entity checks are enabled, fetches fresh permissions without query-layer retries
     * and rechecks the authorization context. Otherwise relies on backend authorization.
     *
     * @param keyId - The stored Playground API key ID to authorize for rotation.
     * @returns Whether the key may be updated, or false when the key ID is missing.
     * @throws If account access is unavailable, changes during the lookup, or the lookup fails.
     */
    authorizeRotation: async (keyId: number) => {
      const { username, restricted } = authorizationRef.current;
      if (
        !username ||
        !authorizationRef.current.permissions.can(
          'create_playground_inference_api_key'
        )
      ) {
        throw new Error(
          'You do not have permission to use the Model Playground.'
        );
      }
      if (!keyId) return false;
      if (!authorizationRef.current.inferenceApiKeyEntityPermissions) {
        return true;
      }

      const effectivePermissions = await queryClient.fetchQuery({
        ...inferencePermissionQueries.apiKey(username, restricted, keyId),
        retry: false,
        staleTime: 0,
      });
      if (
        authorizationRef.current.username !== username ||
        authorizationRef.current.restricted !== restricted ||
        !authorizationRef.current.inferenceApiKeyEntityPermissions ||
        !authorizationRef.current.permissions.can(
          'create_playground_inference_api_key'
        )
      ) {
        throw new Error('Your Model Playground access has changed.');
      }
      return effectivePermissions.allowed.update_inference_api_key === true;
    },
  };
};
