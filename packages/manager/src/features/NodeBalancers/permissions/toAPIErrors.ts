import type { APIError } from '@linode/api-v4';

const isFieldError = (value: unknown): value is APIError =>
  typeof value === 'object' &&
  value !== null &&
  'reason' in value &&
  typeof value.reason === 'string';

/**
 * Normalizes a thrown request error to the `APIError[]` shape Cloud Manager
 * already passes to `getAPIErrorOrDefault`.
 *
 * Axios rejects with that array directly. The Compute UI ky client throws an
 * `HTTPError` with the array on `errors`.
 */
export const toAPIErrors = (error: unknown): APIError[] | null => {
  if (error === null || error === undefined) {
    return null;
  }

  if (Array.isArray(error) && error.every(isFieldError)) {
    return error;
  }

  if (
    typeof error === 'object' &&
    'errors' in error &&
    Array.isArray(error.errors) &&
    error.errors.every(isFieldError)
  ) {
    return error.errors;
  }

  if (error instanceof Error) {
    return [{ reason: error.message }];
  }

  return [{ reason: 'An unexpected error occurred.' }];
};
