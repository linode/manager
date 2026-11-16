import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { BucketRateLimitTable } from './BucketRateLimitTable';

import type { RadioButtonElement } from '@akamai/cds-components';

// recent bucket rate limit changes cause these tests to fail + bug when opening up Create Bucket drawer.
// commenting out these tests for now + will investigate in a separate PR (need to investigate further)
describe('BucketRateLimitTable', () => {
  it('renders the heading and tooltip in a CDS form field', () => {
    const { container, getByTestId, getByText } = renderWithTheme(
      <BucketRateLimitTable endpointType="E1" />
    );
    const field = container.querySelector('cds-form-field');
    const label = field?.querySelector('cds-form-label');

    expect(field).toBeInTheDocument();
    expect(label).toContainElement(getByTestId('bucketRateLimit'));
    expect(getByTestId('bucketRateLimit').tagName).toBe('DIV');
    expect(label).toHaveTextContent('Bucket Rate Limits');
    expect(label?.querySelector('cds-popover')).toBeInTheDocument();
    expect(getByText(/This endpoint type supports up to 750/)).toBeVisible();
    expect(getByText(/This endpoint type supports up to 750/).tagName).toBe(
      'P'
    );
  });

  it('should render a BucketRateLimitTable', () => {
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <BucketRateLimitTable endpointType="E2" />
    );

    expect(getByTestId('bucket-rate-limit-table')).toHaveStyle(
      'white-space: nowrap'
    );

    // ensure table headers render as expected
    const headers = ['Limits', 'GET', 'PUT', 'LIST', 'DELETE', 'OTHER'];
    headers.forEach((header) => {
      expect(getByText(header)).toBeInTheDocument();
    });

    // ensure all rows render
    const rows = getByTestId('bucket-rate-limit-table').querySelectorAll(
      'cds-table-row'
    );
    // 1 header row + 2 data rows
    expect(rows).toHaveLength(3);

    // if endpoint type is not E3, table data should not contain value 20,000
    const limitValue5000 = getByText('5,000');
    expect(limitValue5000).toBeVisible();
    const limitValue20000 = queryByText('20,000');
    expect(limitValue20000).not.toBeInTheDocument();
  });

  it('should update the limit table value for an E3 endpoint', () => {
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <BucketRateLimitTable endpointType="E3" />
    );

    // ensure all rows render
    const rows = getByTestId('bucket-rate-limit-table').querySelectorAll(
      'cds-table-row'
    );
    // 1 header row + 2 data rows
    expect(rows).toHaveLength(3);

    // if endpoint type is E3, table data should contain value 20,000
    const limitValue20000 = getByText('20,000');
    expect(limitValue20000).toBeVisible();
    const limitValue5000 = queryByText('5,000');
    expect(limitValue5000).not.toBeInTheDocument();
  });

  it('renders a two-line description and read-only CDS limit options', async () => {
    const { getByTestId, getByText } = renderWithTheme(
      <BucketRateLimitTable endpointType="E3" />
    );
    const description = getByText(/Specifies the maximum requests per second/);
    const choices = getByTestId(
      'bucket-rate-limit-table'
    ).querySelectorAll<RadioButtonElement>('cds-radio-button');

    expect(description.querySelector('br')).toBeInTheDocument();
    expect(description).toHaveTextContent(
      'To increase it, open a support ticket.'
    );
    expect(description).not.toHaveTextContent('Understand');
    expect(choices).toHaveLength(2);

    for (const choice of choices) {
      await choice.updateComplete;
      expect(choice.readonly).toBe(true);
      expect(choice.disabled).toBe(false);
    }
    expect(choices[0]).toHaveTextContent('Default');
    expect(choices[0].checked).toBe(true);
    expect(choices[1]).toHaveTextContent('Maximum');
    expect(choices[1].checked).toBe(false);
  });
});
