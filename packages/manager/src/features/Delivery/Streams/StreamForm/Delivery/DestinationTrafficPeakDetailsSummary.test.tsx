import { dataCompressionType, type TrafficPeakDetails } from '@linode/api-v4';
import { screen } from '@testing-library/react';
import React from 'react';
import { expect } from 'vitest';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { DestinationTrafficPeakDetailsSummary } from './DestinationTrafficPeakDetailsSummary';

describe('DestinationTrafficPeakDetailsSummary', () => {
  it('renders endpoint URL, authentication type, and masked credentials', () => {
    const details: TrafficPeakDetails = {
      authentication: {
        type: 'basic',
      },
      content_type: 'application/json',
      endpoint_url: 'https://example.com/',
      data_compression: dataCompressionType.Gzip,
    };

    renderWithTheme(<DestinationTrafficPeakDetailsSummary {...details} />);

    expect(screen.getByText('https://example.com/')).toBeVisible();
    expect(screen.getByText('Basic')).toBeVisible();
    expect(screen.getByTestId('username')).toHaveTextContent(
      '*****************'
    );
    expect(screen.getByTestId('password')).toHaveTextContent(
      '*****************'
    );
  });
});
