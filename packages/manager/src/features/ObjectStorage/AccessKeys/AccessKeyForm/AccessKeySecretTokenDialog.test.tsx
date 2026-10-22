import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import copy from 'copy-to-clipboard';
import React from 'react';

import { objectStorageKeyFactory } from 'src/factories';
import { useRegionLabelLookup } from 'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { AccessKeySecretTokenDialog } from './AccessKeySecretTokenDialog';

vi.mock('src/features/ObjectStorage/shared/hooks/useRegionLabelLookup', () => ({
  useRegionLabelLookup: vi.fn(),
}));

vi.mock('copy-to-clipboard', () => ({
  default: vi.fn(),
}));

const objectStorageKey = objectStorageKeyFactory.build({
  access_key: 'example-access-key',
  secret_key: 'example-secret-key',
  regions: [
    {
      id: 'us-east',
      endpoint_type: 'E1',
      s3_endpoint: 'us-east-1.linodeobjects.com',
    },
    {
      id: 'us-southeast',
      endpoint_type: 'E2',
      s3_endpoint: 'us-southeast-1.linodeobjects.com',
    },
  ],
});

const endpointLabels = [
  'US, Newark, NJ: us-east-1.linodeobjects.com',
  'US, Atlanta, GA: us-southeast-1.linodeobjects.com',
];

const regionLabelLookupResult: ReturnType<typeof useRegionLabelLookup> = {
  errors: null,
  isError: false,
  isLoading: false,
  regionLabelLookup: {
    get: (regionId) =>
      new Map([
        ['us-east', 'US, Newark, NJ'],
        ['us-southeast', 'US, Atlanta, GA'],
      ]).get(regionId) ?? regionId,
  },
};

const props = {
  objectStorageKey,
  onClose: vi.fn(),
  open: true,
  title: 'Access Keys',
};

describe('AccessKeySecretTokenDialog', () => {
  beforeEach(() => {
    vi.mocked(useRegionLabelLookup).mockReset();
    vi.mocked(useRegionLabelLookup).mockReturnValue(regionLabelLookupResult);
    vi.mocked(copy).mockReset();
    props.onClose.mockClear();
  });

  it('keeps credentials visible while hiding hostname copying during region loading', () => {
    vi.mocked(useRegionLabelLookup).mockReturnValue({
      ...regionLabelLookupResult,
      isLoading: true,
    });

    renderWithTheme(<AccessKeySecretTokenDialog {...props} />);

    expect(
      screen.getByTestId('drawer').querySelector('cds-loading-spinner')
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Access Key' })).toHaveValue(
      objectStorageKey.access_key
    );
    expect(screen.getByRole('textbox', { name: 'Secret Key' })).toHaveValue(
      objectStorageKey.secret_key
    );
    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    expect(screen.queryByText('Copy all')).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('displays labeled hostnames and enables copying once regions finish loading', async () => {
    vi.mocked(useRegionLabelLookup).mockReturnValue({
      ...regionLabelLookupResult,
      isLoading: true,
    });
    const { rerender } = renderWithTheme(
      <AccessKeySecretTokenDialog {...props} />
    );

    vi.mocked(useRegionLabelLookup).mockReturnValue(regionLabelLookupResult);
    rerender(<AccessKeySecretTokenDialog {...props} />);

    expect(
      screen.getByTestId('drawer').querySelector('cds-loading-spinner')
    ).not.toBeInTheDocument();
    for (const label of endpointLabels) {
      expect(screen.getByDisplayValue(label)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: `Copy ${label} to clipboard` })
      ).toBeInTheDocument();
    }

    await userEvent.click(screen.getByText('Copy all'));

    expect(copy).toHaveBeenCalledWith(endpointLabels.join('\n'));
  });

  it('hides Copy all when there is only one region', () => {
    renderWithTheme(
      <AccessKeySecretTokenDialog
        {...props}
        objectStorageKey={{
          ...objectStorageKey,
          regions: [objectStorageKey.regions[0]],
        }}
      />
    );

    expect(screen.getByDisplayValue(endpointLabels[0])).toBeInTheDocument();
    expect(screen.queryByText('Copy all')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: `Copy ${endpointLabels[0]} to clipboard`,
      })
    ).toBeInTheDocument();
  });

  it('keeps credentials available when there are no regions', () => {
    renderWithTheme(
      <AccessKeySecretTokenDialog
        {...props}
        objectStorageKey={{ ...objectStorageKey, regions: [] }}
      />
    );

    expect(screen.getByRole('list')).toBeEmptyDOMElement();
    expect(screen.queryByText('Copy all')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Access Key' })).toHaveValue(
      objectStorageKey.access_key
    );
    expect(screen.getByRole('textbox', { name: 'Secret Key' })).toHaveValue(
      objectStorageKey.secret_key
    );
  });

  it('closes when the user confirms saving the secret key', async () => {
    renderWithTheme(<AccessKeySecretTokenDialog {...props} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'I Have Saved My Secret Key' })
    );

    expect(props.onClose).toHaveBeenCalledOnce();
  });
});
