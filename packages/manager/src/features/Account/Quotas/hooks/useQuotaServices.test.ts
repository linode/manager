import { renderHook, waitFor } from '@testing-library/react';

import { wrapWithTheme } from 'src/utilities/testHelpers';

import { volumesQuotaService } from '../quotaServices';
import { useQuotaServices } from './useQuotaServices';

const queryMocks = vi.hoisted(() => ({
  useAccountSettings: vi.fn(),
  useIsInferencePlatformEnabled: vi.fn(),
  useIsQuotasIamEnabled: vi.fn(),
  useAccountPermissions: vi.fn(),
  useProfile: vi.fn(),
}));

vi.mock('@linode/queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@linode/queries')>();
  return {
    ...actual,
    useAccountSettings: queryMocks.useAccountSettings,
    useProfile: queryMocks.useProfile,
  };
});

vi.mock('src/features/Account/permissions/useIsQuotasIamEnabled', () => ({
  useIsQuotasIamEnabled: queryMocks.useIsQuotasIamEnabled,
}));

vi.mock('src/features/Account/permissions/useAccountPermissions', () => ({
  useAccountPermissions: queryMocks.useAccountPermissions,
}));

vi.mock('src/features/InferencePlatform/utils', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('src/features/InferencePlatform/utils')
    >();
  return {
    ...actual,
    useIsInferencePlatformEnabled: queryMocks.useIsInferencePlatformEnabled,
  };
});

describe('useQuotaServices', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    queryMocks.useProfile.mockReturnValue({
      data: { restricted: false },
      isFetching: false,
    });
    queryMocks.useAccountSettings.mockReturnValue({
      data: { object_storage: 'active' },
      isFetching: false,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: true },
      isLoading: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: false,
      isLoading: false,
    });
  });

  it('includes the Volumes service when the flag is on and Quotas RBAC is not active', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: true } }),
    });

    expect(result.current.data?.map((service) => service.type)).toContain(
      'volumes'
    );
    expect(result.current.restrictedServices).toEqual([]);
  });

  it('excludes the Volumes service when the flag is off', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: false } }),
    });

    expect(result.current.data?.map((service) => service.type)).not.toContain(
      'volumes'
    );
    expect(result.current.restrictedServices).toEqual([]);
  });

  it('includes the Volumes service when Quotas RBAC is active and the user has permission', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: true,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: true },
      isLoading: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: true } }),
    });

    expect(result.current.data?.map((service) => service.type)).toContain(
      'volumes'
    );
    expect(result.current.restrictedServices).toEqual([]);
  });

  it('excludes the Volumes service and reports it as restricted when Quotas RBAC is active and the user lacks permission', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: true,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: false },
      isLoading: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: true } }),
    });

    expect(result.current.data?.map((service) => service.type)).not.toContain(
      'volumes'
    );
    expect(result.current.restrictedServices).toEqual([volumesQuotaService]);
  });

  it('does not report Volumes as restricted when the flag is off, even without permission', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: true,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: false },
      isLoading: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: false } }),
    });

    expect(result.current.restrictedServices).toEqual([]);
  });

  it('is fetching while permissions are loading and Quotas RBAC is active', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: true,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: false },
      isLoading: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: true } }),
    });

    expect(result.current.isFetching).toBe(true);
  });

  it('is not fetching due to permissions when Quotas RBAC is not active, even if the permissions query is loading', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useAccountPermissions.mockReturnValue({
      data: { list_volume_quotas: false },
      isLoading: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: true } }),
    });

    expect(result.current.isFetching).toBe(false);
  });

  it('excludes Object Storage for restricted users', async () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useProfile.mockReturnValue({
      data: { restricted: true },
      isFetching: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, { flags: { blockStorageQuotas: false } }),
    });

    await waitFor(() => {
      expect(result.current.data?.map((service) => service.type)).not.toContain(
        'object-storage'
      );
    });
  });

  it('includes Serverless Inference when the platform is enabled for the account and inference2026LA is on', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) => wrapWithTheme(ui, { flags: { inference2026LA: true } }),
    });

    expect(result.current.data?.map((service) => service.type)).toContain(
      'serverlessInference'
    );
  });

  it('excludes Serverless Inference when the account lacks the AI Inference capability, even with flags on', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: false,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) =>
        wrapWithTheme(ui, {
          flags: { inference2026LA: true, inferencePlatform: true },
        }),
    });

    expect(result.current.data?.map((service) => service.type)).not.toContain(
      'serverlessInference'
    );
  });

  it('excludes Serverless Inference when inference2026LA is off, even when the platform is enabled', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) => wrapWithTheme(ui, { flags: { inference2026LA: false } }),
    });

    expect(result.current.data?.map((service) => service.type)).not.toContain(
      'serverlessInference'
    );
  });

  it('reports isFetching while Serverless Inference eligibility is still resolving', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: false,
      isLoading: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) => wrapWithTheme(ui, { flags: { inference2026LA: true } }),
    });

    expect(result.current.isFetching).toBe(true);
    expect(result.current.data?.map((service) => service.type)).not.toContain(
      'serverlessInference'
    );
  });

  it('includes Serverless Inference and stops fetching once eligibility resolves', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: false,
      isLoading: true,
    });

    const { rerender, result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) => wrapWithTheme(ui, { flags: { inference2026LA: true } }),
    });
    expect(result.current.isFetching).toBe(true);

    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: true,
      isLoading: false,
    });
    rerender();

    expect(result.current.isFetching).toBe(false);
    expect(result.current.data?.map((service) => service.type)).toContain(
      'serverlessInference'
    );
  });

  it('ignores inference eligibility loading when inference2026LA is off', () => {
    queryMocks.useIsQuotasIamEnabled.mockReturnValue({
      isQuotasIamEnabled: false,
    });
    queryMocks.useIsInferencePlatformEnabled.mockReturnValue({
      isInferencePlatformEnabled: false,
      isLoading: true,
    });

    const { result } = renderHook(() => useQuotaServices(), {
      wrapper: (ui) => wrapWithTheme(ui, { flags: { inference2026LA: false } }),
    });

    expect(result.current.isFetching).toBe(false);
  });
});
