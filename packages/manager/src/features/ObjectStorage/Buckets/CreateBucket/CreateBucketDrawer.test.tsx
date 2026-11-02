import { regionFactory } from '@linode/utilities';
import { act, fireEvent, waitFor } from '@testing-library/react';
import * as React from 'react';

import { objectStorageEndpointsFactory } from 'src/factories';
import {
  changeCdsTextField,
  expectCdsFormError,
  getCdsTextFieldInput,
} from 'src/features/ObjectStorage/shared/utils/testHelpers';
import {
  renderWithTheme,
  renderWithThemeAndHookFormContext,
} from 'src/utilities/testHelpers';

import { CreateBucketDrawer } from './CreateBucketDrawer';

const props = {
  isOpen: true,
  onClose: vi.fn(),
  onCreate: vi.fn(),
};

const queryMocks = vi.hoisted(() => ({
  createBucket: vi.fn(),
  useAccountAgreements: vi.fn(),
  useAccountSettings: vi.fn(),
  useNetworkTransferPricesQuery: vi.fn(),
  useObjectStorageBuckets: vi.fn(),
  useObjectStorageEndpoints: vi.fn(),
  useObjectStorageRegions: vi.fn(),
  useObjectStorageTypesQuery: vi.fn(),
  useProfile: vi.fn(),
}));

vi.mock('@linode/queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@linode/queries')>();
  return {
    ...actual,
    useAccountAgreements: queryMocks.useAccountAgreements,
    useAccountSettings: queryMocks.useAccountSettings,
    useNetworkTransferPricesQuery: queryMocks.useNetworkTransferPricesQuery,
    useProfile: queryMocks.useProfile,
  };
});

vi.mock('src/queries/object-storage/queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('src/queries/object-storage/queries')>();
  return {
    ...actual,
    useCreateBucketMutation: () => ({
      isPending: false,
      mutateAsync: queryMocks.createBucket,
    }),
    useObjectStorageEndpointsQuery: queryMocks.useObjectStorageEndpoints,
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

vi.mock(
  '../../shared/components/RegionSelect/ObjectStorageRegionSelect',
  () => ({
    ObjectStorageRegionSelect: ({
      disabled,
      onChange,
      selectedRegion,
    }: {
      disabled?: boolean;
      onChange: (value: string) => void;
      selectedRegion?: string;
    }) => (
      <select
        aria-label="Region"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        value={selectedRegion ?? ''}
      >
        <option value="">Select a region</option>
        <option value="us-sea">Seattle</option>
      </select>
    ),
  })
);

vi.mock('../../shared/hooks/useIsInfrequentAccessStorageSupported', () => ({
  useIsInfrequentAccessStorageSupported: () => ({
    isInfrequentAccessStorageSupported: false,
    isLoading: false,
  }),
}));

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
    queryMocks.createBucket.mockResolvedValue({});
    queryMocks.useProfile.mockReturnValue({
      data: { restricted: false },
    });
    queryMocks.useAccountAgreements.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
    queryMocks.useAccountSettings.mockReturnValue({
      data: { object_storage: 'active' },
      isLoading: false,
    });
    queryMocks.useNetworkTransferPricesQuery.mockReturnValue({
      data: [],
      isLoading: false,
    });
    queryMocks.useObjectStorageTypesQuery.mockReturnValue({
      data: [],
      isLoading: false,
    });
    queryMocks.useObjectStorageRegions.mockReturnValue({
      errors: null,
      isError: false,
      isLoading: false,
      isPending: false,
      objectStorageRegions: [regionFactory.build({ id: 'us-sea' })],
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

  it('should render the drawer', async () => {
    const { getByTestId, getByText, getByRole, queryByText } =
      renderWithThemeAndHookFormContext({
        component: <CreateBucketDrawer {...props} />,
      });

    await waitFor(() => {
      expect(getByTestId('drawer-title')).toBeVisible();
      expect(queryByText('Bucket Name')).not.toBeInTheDocument();
      expect(getByRole('combobox', { name: 'Region' })).toBeVisible();
      expect(getByText('Cancel')).toBeVisible();
      expect(getByTestId('create-bucket-button')).toBeVisible();
      expect(queryByText('Endpoint Type')).not.toBeInTheDocument();
    });
  });

  it('should not display the endpoint selector if regions is not selected', async () => {
    const { queryByText } = renderWithThemeAndHookFormContext({
      component: <CreateBucketDrawer {...props} />,
    });

    await waitFor(() => {
      expect(queryByText('Endpoint Type')).not.toBeInTheDocument();
    });
  });

  it('should close the drawer', async () => {
    const { findByRole } = renderWithThemeAndHookFormContext({
      component: <CreateBucketDrawer {...props} />,
    });

    const cancelButton = await findByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButton);
    await waitFor(() => {
      expect(props.onClose).toHaveBeenCalledExactlyOnceWith();
    });
  });

  it('binds the bucket name field and validates on blur', async () => {
    const { findByTestId, getByRole } = renderWithThemeAndHookFormContext({
      component: <CreateBucketDrawer {...props} />,
    });

    fireEvent.change(getByRole('combobox', { name: 'Region' }), {
      target: { value: 'us-sea' },
    });

    const host = await findByTestId('label');
    const input = await getCdsTextFieldInput(host);
    expect(host.tagName).toBe('CDS-TEXT-FIELD');
    await waitFor(() => {
      expect(input).toHaveAccessibleName('Bucket Name');
    });

    await changeCdsTextField(host, 'ab');
    await act(async () => {
      host.dispatchEvent(new CustomEvent('blurred', { bubbles: true }));
    });
    await expectCdsFormError(
      'Bucket name must be between 3 and 63 characters.'
    );
    await waitFor(() => {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    await changeCdsTextField(host, 'my-bucket');
    await act(async () => {
      host.dispatchEvent(new CustomEvent('blurred', { bubbles: true }));
    });
    await waitFor(() => {
      expect(input).not.toHaveAttribute('aria-invalid', 'true');
    });

    fireEvent.click(getByRole('button', { name: 'Create bucket' }));
    await waitFor(() => {
      expect(queryMocks.createBucket).toHaveBeenCalledWith(
        expect.objectContaining({ label: 'my-bucket' })
      );
    });
  });

  it('disables the bucket name field for restricted users', async () => {
    const TestDrawer = () => {
      const [restricted, setRestricted] = React.useState(false);
      queryMocks.useProfile.mockReturnValue({ data: { restricted } });

      return (
        <>
          <button onClick={() => setRestricted(true)} type="button">
            Restrict user
          </button>
          <CreateBucketDrawer {...props} />
        </>
      );
    };
    const { findByTestId, getByRole, getByText } = renderWithTheme(
      <TestDrawer />
    );

    fireEvent.change(getByRole('combobox', { name: 'Region' }), {
      target: { value: 'us-sea' },
    });

    const host = await findByTestId('label');
    const input = await getCdsTextFieldInput(host);
    expect(input).toBeEnabled();

    fireEvent.click(getByText('Restrict user'));

    await waitFor(() => {
      expect(host).toBeInTheDocument();
      expect(input).toBeDisabled();
      expect(getByRole('combobox', { name: 'Region' })).toBeDisabled();
      expect(getByRole('button', { name: 'Create bucket' })).toBeDisabled();
    });
  });
});
