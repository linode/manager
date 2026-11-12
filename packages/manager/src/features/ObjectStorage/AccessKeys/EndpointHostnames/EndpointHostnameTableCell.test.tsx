import '@testing-library/jest-dom';
import React from 'react';

import { objectStorageKeyFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { EndpointHostnameTableCell } from './EndpointHostnameTableCell';

import type { ObjectStorageKeyRegions } from '@linode/api-v4';

describe('EndpointHostnameTableCell', () => {
  it('should render  "None" when there are no regions', () => {
    const formatEndpoint = vi.fn<(region: ObjectStorageKeyRegions) => string>();
    const storageKeyData = objectStorageKeyFactory.build({
      regions: [],
    });
    const { getByText } = renderWithTheme(
      <EndpointHostnameTableCell
        formatEndpoint={formatEndpoint}
        storageKeyData={storageKeyData}
      />
    );

    expect(getByText('None')).toBeInTheDocument();
    expect(formatEndpoint).not.toHaveBeenCalled();
  });

  test('should render  "Regions/S3 Hostnames" cell when there are regions', () => {
    const formatEndpoint = vi
      .fn<(region: ObjectStorageKeyRegions) => string>()
      .mockReturnValue('US, Newark, NJ (E1): alpha.test.com');
    const storageKeyData = objectStorageKeyFactory.build({
      regions: [
        {
          id: 'us-east',
          s3_endpoint: 'alpha.test.com',
          endpoint_type: 'E1',
        },
      ],
    });

    const { getByText, queryByText } = renderWithTheme(
      <EndpointHostnameTableCell
        formatEndpoint={formatEndpoint}
        storageKeyData={storageKeyData}
      />
    );

    expect(
      getByText('US, Newark, NJ (E1): alpha.test.com')
    ).toBeInTheDocument();
    expect(queryByText('Show All')).not.toBeInTheDocument();
    expect(formatEndpoint).toHaveBeenCalledWith(storageKeyData.regions[0]);
  });
  test('should render all  "Regions/S3 Hostnames" in the cell when there are multiple regions', async () => {
    const formatEndpoint = vi.fn(
      (region: ObjectStorageKeyRegions) =>
        `${region.id} (${region.endpoint_type}): ${region.s3_endpoint}`
    );
    const storageKeyData = objectStorageKeyFactory.build({
      regions: [
        {
          id: 'us-east',
          s3_endpoint: 'alpha.test.com',
          endpoint_type: 'E1',
        },
        {
          id: 'us-south',
          s3_endpoint: 'alpha.test.com',
          endpoint_type: 'E1',
        },
      ],
    });

    const { findByText, getByText } = renderWithTheme(
      <EndpointHostnameTableCell
        formatEndpoint={formatEndpoint}
        storageKeyData={storageKeyData}
      />
    );

    expect(
      await findByText('us-east (E1): alpha.test.com', { exact: false })
    ).toBeInTheDocument();
    expect(getByText(/\+ 1 region/)).toBeInTheDocument();
    expect(getByText('Show All')).toBeInTheDocument();
    expect(formatEndpoint.mock.calls.map(([region]) => region)).toEqual(
      expect.arrayContaining(storageKeyData.regions)
    );
  });
});
