import { createApiKey, updateApiKey } from '@linode/api-v4';

import type { ApiKeyStatus, CreateApiKeyResponse } from '@linode/api-v4';

const PLAYGROUND_KEY_STORAGE_KEY_PREFIX = 'inference_playground_key';
const KEY_EXPIRY_BUFFER_MS = 60 * 1000; // 1 minute buffer before expiry

interface StoredPlaygroundKey {
  expiry: null | string;
  id: number;
  key: string;
  status: ApiKeyStatus;
}

export interface PlaygroundKeyAuthorization {
  authorizeRotation: (keyId: number) => Promise<boolean>;
  canCreatePlayground: boolean;
}

const requirePlaygroundPermission = (allowed: boolean): void => {
  if (!allowed) {
    throw new Error(
      'You do not have permission to create Playground API keys.'
    );
  }
};

/**
 * Builds the per-user session storage key.
 * Format: inference_playground_key_<username>
 */
const getStorageKey = (username: string): string =>
  `${PLAYGROUND_KEY_STORAGE_KEY_PREFIX}_${username}`;

/**
 * Generates a unique label for playground keys.
 * Format: playground-<username>-<random-suffix>
 */
const generatePlaygroundKeyLabel = (username: string): string => {
  const randomSuffix = crypto.randomUUID().substring(0, 8);
  return `playground-${username}-${randomSuffix}`;
};

/**
 * Checks if a stored key is expired or about to expire.
 */
const isKeyExpiredOrExpiring = (expiry: null | string): boolean => {
  if (!expiry) {
    return false; // No expiry means never expires
  }

  const expiryTime = new Date(expiry).getTime();
  if (isNaN(expiryTime)) {
    return false;
  }

  return expiryTime - KEY_EXPIRY_BUFFER_MS <= Date.now();
};

/**
 * Retrieves the playground key from session storage if it exists and is not revoked.
 * Note: This returns the key even if expired - the caller can decide to rotate it.
 */
export const getStoredPlaygroundKey = (
  username: string
): null | StoredPlaygroundKey => {
  try {
    const stored = sessionStorage.getItem(getStorageKey(username));
    if (!stored) {
      return null;
    }

    const parsedKey: StoredPlaygroundKey = JSON.parse(stored);

    // Only reject revoked keys - expired keys can be rotated
    if (parsedKey.status === 'revoked') {
      clearStoredPlaygroundKey(username);
      return null;
    }

    return parsedKey;
  } catch {
    // Invalid JSON or storage error
    clearStoredPlaygroundKey(username);
    return null;
  }
};

/**
 * Stores a playground key in session storage under a per-user key.
 * @param keyResponse - The API key response to store
 * @param username - The owner of the key (current user's username)
 */
export const storePlaygroundKey = (
  keyResponse: CreateApiKeyResponse,
  username: string
): void => {
  const keyData: StoredPlaygroundKey = {
    expiry: keyResponse.expiry,
    id: keyResponse.id,
    key: keyResponse.key,
    status: keyResponse.status,
  };

  sessionStorage.setItem(getStorageKey(username), JSON.stringify(keyData));
};

/**
 * Clears the stored playground key for a user from session storage.
 * @param username - The owner of the key (current user's username)
 */
export const clearStoredPlaygroundKey = (username: string): void => {
  sessionStorage.removeItem(getStorageKey(username));
};

/**
 * Creates a new playground API key via the Linode API.
 * @param username - The current user's username for generating a unique label
 * @param allowed - Whether the current account permission allows Playground key creation
 */
export const createPlaygroundKey = async (
  username: string,
  allowed: boolean
): Promise<CreateApiKeyResponse> => {
  requirePlaygroundPermission(allowed);
  const label = generatePlaygroundKeyLabel(username);

  const response = await createApiKey({
    key_type: 'playground',
    label,
  });

  // Store the key in session storage
  storePlaygroundKey(response, username);

  return response;
};

/**
 * Rotates an existing playground key by calling PUT.
 * This generates new credentials and resets the expiry to +15 minutes.
 * @param keyId - The ID of the playground key to rotate
 * @param username - The owner of the key (current user's username)
 * @returns The rotated key response with new credentials
 */
export const rotatePlaygroundKey = async (
  keyId: number,
  username: string
): Promise<CreateApiKeyResponse> => {
  // For playground keys, PUT performs rotation - label/description are ignored
  // but the server requires a valid payload structure
  const response = await updateApiKey(keyId, {});

  // Store the rotated key in session storage
  storePlaygroundKey(response, username);

  return response;
};

/**
 * Performs one Playground credential preparation operation.
 * Requires account-level Playground creation permission for every credential source.
 * - If COMPUTE_INFERENCE_API_KEY env var is set, uses that directly
 * - If a valid (non-expired) key exists in session storage, returns it
 * - If the key is expired/expiring, rotates it when authorized or creates a replacement when denied
 * - If rotation authorization or rotation fails, clears the stored key and attempts to create a replacement
 * - If no key exists, creates a new one
 * @param username - The current user's username for creating new keys
 * @param authorization - Live account access and the stored-key rotation authorization check
 * @param onStatusChange - Receives credential lookup, rotation, and creation progress messages
 * @returns The API key string to be used for inference requests.
 * @throws If account access is denied or key creation fails.
 */
const preparePlaygroundKey = async (
  username: string,
  authorization: PlaygroundKeyAuthorization,
  onStatusChange?: (message: string) => void
): Promise<string> => {
  requirePlaygroundPermission(authorization.canCreatePlayground);
  // If a static API key is configured via env, use it directly
  const envApiKey = import.meta.env.COMPUTE_INFERENCE_API_KEY;
  if (envApiKey) {
    return envApiKey;
  }

  const storedKey = getStoredPlaygroundKey(username);

  if (storedKey) {
    // Check if the key is expired (by timestamp or server status) or about to expire
    if (
      isKeyExpiredOrExpiring(storedKey.expiry) ||
      storedKey.status === 'expired'
    ) {
      onStatusChange?.(
        'Checking permission to renew your Playground API key...'
      );
      let canRotate = false;
      try {
        canRotate = await authorization.authorizeRotation(storedKey.id);
      } catch {
        clearStoredPlaygroundKey(username);
      }
      if (canRotate) {
        requirePlaygroundPermission(authorization.canCreatePlayground);
        onStatusChange?.('Renewing your Playground API key...');
        try {
          const rotatedKey = await rotatePlaygroundKey(storedKey.id, username);
          return rotatedKey.key;
        } catch {
          clearStoredPlaygroundKey(username);
        }
      }
    } else {
      // Key is still valid, use it
      return storedKey.key;
    }
  }

  // Missing, unusable, or rotation-denied key - create with current account permission
  onStatusChange?.('Creating your Playground API key...');
  const newKey = await createPlaygroundKey(
    username,
    authorization.canCreatePlayground
  );
  return newKey.key;
};

let pendingPreparation:
  | undefined
  | { promise: Promise<string>; username: string };

/**
 * Gets Playground credentials without overlapping preparation operations.
 * Concurrent callers with the same username share the pending result; other
 * usernames wait for it to settle before starting their own preparation.
 * Cancelling a prompt does not cancel preparation, since overlapping rotations
 * of the same key can invalidate credentials returned by an earlier rotation.
 * Each caller's live account permission is checked before waiting and again
 * before returning credentials. Settled operations release the pending guard.
 * @param username - The current user's username, used to identify shared preparation
 * @param authorization - Live account access and the stored-key rotation authorization check
 * @param onStatusChange - Receives preparation progress or a waiting message when joining pending work
 * @returns The prepared API key string for an authorized caller.
 * @throws If account access is denied or credential preparation fails.
 */
export const getOrCreatePlaygroundKey = async (
  username: string,
  authorization: PlaygroundKeyAuthorization,
  onStatusChange?: (message: string) => void
): Promise<string> => {
  requirePlaygroundPermission(authorization.canCreatePlayground);

  while (pendingPreparation) {
    const pending = pendingPreparation;
    onStatusChange?.('Waiting for your Playground API key...');
    if (pending.username === username) {
      const key = await pending.promise;
      requirePlaygroundPermission(authorization.canCreatePlayground);
      return key;
    }
    await pending.promise.catch(() => undefined);
    requirePlaygroundPermission(authorization.canCreatePlayground);
  }

  const pending = {
    promise: preparePlaygroundKey(username, authorization, onStatusChange),
    username,
  };
  pendingPreparation = pending;
  try {
    const key = await pending.promise;
    requirePlaygroundPermission(authorization.canCreatePlayground);
    return key;
  } finally {
    if (pendingPreparation === pending) pendingPreparation = undefined;
  }
};
