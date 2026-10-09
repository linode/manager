import { fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';

import { objectStorageEndpointsFactory } from 'src/factories';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { CreateBucketDrawer } from './CreateBucketDrawer';

const props = {
  isOpen: true,
  onClose: vi.fn(),
};

const queryMocks = vi.hoisted(() => ({
  useAccountAgreements: vi.fn(),
  useAccountSettings: vi.fn(),
  useNetworkTransferPricesQuery: vi.fn(),
  useObjectStorageBuckets: vi.fn(),
  useObjectStorageEndpoints: vi.fn(),
  useObjectStorageRegions: vi.fn(),
  useObjectStorageTypesQuery: vi.fn(),
}));

vi.mock('src/queries/account/agreements', async () => {
  const actual = await vi.importActual('src/queries/account/agreements');
  return { ...actual, useAccountAgreements: queryMocks.useAccountAgreements };
});

vi.mock('src/queries/account/settings', async () => {
  const actual = await vi.importActual('src/queries/account/settings');
  return { ...actual, useAccountSettings: queryMocks.useAccountSettings };
});

vi.mock('src/queries/network-transfer-prices', async () => {
  const actual = await vi.importActual('src/queries/network-transfer-prices');
  return {
    ...actual,
    useNetworkTransferPricesQuery: queryMocks.useNetworkTransferPricesQuery,
  };
});

vi.mock('src/queries/object-storage', async () => {
  const actual = await vi.importActual('src/queries/object-storage');
  return {
    ...actual,
    useObjectStorageTypesQuery: queryMocks.useObjectStorageTypesQuery,
  };
});

vi.mock(
  'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions',
  async () => {
    const actual = await vi.importActual(
      'src/features/ObjectStorage/shared/hooks/useObjectStorageRegions'
    );
    return {
      ...actual,
      useObjectStorageRegions: queryMocks.useObjectStorageRegions,
    };
  }
);

vi.mock('../hooks/useObjectStorageEndpoints', async () => {
  const actual = await vi.importActual('../hooks/useObjectStorageEndpoints');
  return {
    ...actual,
    useObjectStorageEndpoints: queryMocks.useObjectStorageEndpoints,
  };
});

vi.mock('../hooks/useObjectStorageBuckets', async () => {
  const actual = await vi.importActual('../hooks/useObjectStorageBuckets');
  return {
    ...actual,
    useObjectStorageBuckets: queryMocks.useObjectStorageBuckets,
  };
});

describe('CreateBucketDrawer', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    queryMocks.useAccountAgreements.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    queryMocks.useAccountSettings.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    queryMocks.useNetworkTransferPricesQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    queryMocks.useObjectStorageTypesQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    queryMocks.useObjectStorageRegions.mockReturnValue({
      errors: null,
      isError: false,
      isLoading: false,
      isPending: false,
      objectStorageRegions: [],
      regionsByIdMap: {},
    });
    queryMocks.useObjectStorageEndpoints.mockReturnValue({
      data: [
        objectStorageEndpointsFactory.build({
          endpoint_type: 'E0',
          region: 'us-sea',
          s3_endpoint: null,
        }),
      ],
      isLoading: false,
    });
    queryMocks.useObjectStorageBuckets.mockReturnValue({
      bucketFetchFailedForAllRegions: false,
      bucketFetchFailedForAnyRegion: false,
      data: [],
      error: null,
      errorsByRegionId: null,
      failedRegionIds: [],
      isLoading: false,
      isPending: false,
      regionListLoadingErrors: null,
    });
  });

  it('should render the drawer', () => {
    const { getByTestId, getByText, queryByText } =
      renderWithThemeAndHookFormContext({
        component: <CreateBucketDrawer {...props} />,
      });

    waitFor(() => {
      expect(getByTestId('drawer-title')).toBeVisible();
      expect(getByText('Bucket Name')).toBeVisible();
      expect(getByText('Region')).toBeVisible();
      expect(getByText('Cancel')).toBeVisible();
      expect(getByTestId('create-bucket-button')).toBeVisible();
      expect(
        queryByText('Object Storage Endpoint Type')
      ).not.toBeInTheDocument();
    });
  });

  it('should not display the endpoint selector if regions is not selected', () => {
    const { queryByText } = renderWithThemeAndHookFormContext({
      component: <CreateBucketDrawer {...props} />,
    });

    waitFor(() => {
      expect(
        queryByText('Object Storage Endpoint Type')
      ).not.toBeInTheDocument();
    });
  });

  it('should close the drawer', () => {
    const { getByText } = renderWithThemeAndHookFormContext({
      component: <CreateBucketDrawer {...props} />,
    });

    waitFor(() => {
      const cancelButton = getByText('Cancel');
      expect(cancelButton).toBeVisible();
      fireEvent.click(cancelButton);
      expect(props.onClose).toHaveBeenCalled();
    });
  });
});
