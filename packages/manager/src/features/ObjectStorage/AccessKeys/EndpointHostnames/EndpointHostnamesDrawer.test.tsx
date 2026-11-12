import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { objectStorageKeyFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { EndpointHostnamesDrawer } from './EndpointHostnamesDrawer';

// Mock the onClose function
const mockOnClose = vi.fn();

const mockAccessKey = objectStorageKeyFactory.build({
  regions: [
    {
      id: 'region1',
      s3_endpoint: 'endpoint1',
      endpoint_type: 'E1',
    },
    {
      id: 'region2',
      s3_endpoint: 'endpoint2',
      endpoint_type: 'E2',
    },
  ],
});

vi.mock(
  'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup',
  async (importOriginal) => ({
    ...(await importOriginal()),
    useRegionLabelLookup: vi.fn(() => ({
      regionLabelLookup: {
        get: (regionId: string) =>
          new Map([
            ['region1', 'Newark, NJ'],
            ['region2', 'Atlanta, GA'],
          ]).get(regionId) ?? regionId,
      },
    })),
  })
);

vi.mock('src/queries/object-storage/queries', async (importOriginal) => ({
  ...(await importOriginal()),
  useObjectStorageAccessKey: vi.fn(() => ({ data: mockAccessKey })),
}));

describe('EndpointHostnamesDrawer', () => {
  it('renders the drawer with regions and copyable text', () => {
    renderWithTheme(
      <EndpointHostnamesDrawer
        accessKeyId={mockAccessKey.id}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    expect(
      screen.getByRole('dialog', { name: 'Regions / S3 Hostnames' })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('heading', { name: 'Regions / S3 Hostnames' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'region1 (E1): endpoint1' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Copy Atlanta, GA (E2): endpoint2 to clipboard',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Copy Newark, NJ (E1): endpoint1 to clipboard',
      })
    ).toBeInTheDocument();
  });

  it('calls onClose when the drawer is closed', async () => {
    renderWithTheme(
      <EndpointHostnamesDrawer
        accessKeyId={mockAccessKey.id}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const closeButton = screen.getByRole('button', { name: 'Close drawer' });
    await userEvent.click(closeButton);

    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled();
    });
  });
});
