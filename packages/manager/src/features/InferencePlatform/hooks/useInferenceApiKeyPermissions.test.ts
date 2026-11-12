import { getInferencePermissionState } from './useInferenceApiKeyPermissions';

import type { PermissionsCheckResult } from '@akamai/compute-ui-core/iam';

const query = (overrides = {}) => ({
  data: { allowed: {}, mode: 'iam' } as PermissionsCheckResult,
  isError: false,
  isSuccess: true,
  refetch: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

describe('effective Inference permissions', () => {
  it.each([
    undefined,
    null,
    {},
    { data: ['view_inference_api_key'] },
    { allowed: { view_inference_api_key: 'true' } },
    { allowed: { view_inference_api_key: 1 } },
    'view_inference_api_key',
  ])('denies malformed permission data without throwing: %j', (data) => {
    const state = getInferencePermissionState(query({ data }), true);

    expect(state.can('view_inference_api_key')).toBe(false);
  });

  it('only allows permissions explicitly allowed by the client', () => {
    const state = getInferencePermissionState(
      query({ data: { allowed: { create_inference_api_key: true } } }),
      true
    );
    expect(state.can('create_inference_api_key')).toBe(true);
    expect(state.can('create_playground_inference_api_key')).toBe(false);
    expect(state.can('view_inference_api_key')).toBe(false);
  });

  it.each([true, false])(
    'retains the cached permission decision after a failed refresh: %s',
    (allowed) => {
      const state = getInferencePermissionState(
        query({
          isError: true,
          isSuccess: false,
          data: { allowed: { view_inference_api_key: allowed } },
        }),
        true
      );
      expect(state.can('view_inference_api_key')).toBe(allowed);
      expect(state.isChecking).toBe(false);
      expect(state.isError).toBe(true);
    }
  );

  it('does not authorize cached permissions when the check is disabled', () => {
    const state = getInferencePermissionState(
      query({ data: { allowed: { view_inference_api_key: true } } }),
      false
    );
    expect(state.can('view_inference_api_key')).toBe(false);
  });

  it('distinguishes checking, failed, and denied permission checks', () => {
    expect(
      getInferencePermissionState(
        query({ data: undefined, isSuccess: false }),
        true
      ).isChecking
    ).toBe(true);
    expect(
      getInferencePermissionState(
        query({ data: undefined, isSuccess: false, isError: true }),
        true
      ).isError
    ).toBe(true);
    const denied = getInferencePermissionState(query(), true);
    expect(denied.isChecking).toBe(false);
    expect(denied.isError).toBe(false);
    expect(denied.can('delete_inference_api_key')).toBe(false);
  });

  it('settles unavailable checks without authorizing or retrying', async () => {
    const permissionQuery = query({
      data: { allowed: { view_inference_api_key: true } },
    });
    const state = getInferencePermissionState(
      permissionQuery,
      false,
      'API key permission checks are currently unavailable.'
    );

    expect(state.isChecking).toBe(false);
    expect(state.isError).toBe(false);
    expect(state.can('view_inference_api_key')).toBe(false);
    expect(state.reason).toContain('currently unavailable');
    await state.refetch();
    expect(permissionQuery.refetch).not.toHaveBeenCalled();
  });
});
