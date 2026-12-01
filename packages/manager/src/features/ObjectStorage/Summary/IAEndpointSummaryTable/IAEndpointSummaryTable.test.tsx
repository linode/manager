import React from 'react';

import { objectStorageEndpointsFactory } from 'src/factories';
import { objEndpointQuotaFactory } from 'src/factories/quotas';
import { useQuotasWithUsageQuery } from 'src/features/Account/Quotas/hooks/useQuotasWithUsageQuery';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { IAEndpointSummaryTable } from './IAEndpointSummaryTable';
import classes from './IAEndpointSummaryTable.module.css';

vi.mock('src/features/Account/Quotas/hooks/useQuotasWithUsageQuery');

describe('IAEndpointSummaryTable', () => {
  it.each([3, 0, null, undefined])(
    'renders endpoint summary data and the buckets link when usage is %s',
    async (usage) => {
      const endpointName = 'nl-ams-obj-ia0.linodeobjects.com';
      const regionLabel = 'NL, Amsterdam';
      const endpoint = objectStorageEndpointsFactory.build({
        region_label: regionLabel,
        s3_endpoint: endpointName,
      });

      vi.mocked(useQuotasWithUsageQuery).mockReturnValue({
        data:
          usage === undefined
            ? []
            : [
                {
                  quota: objEndpointQuotaFactory.build({
                    quota_id: `obj-buckets-${endpoint.s3_endpoint}`,
                  }),
                  hasUsage: true,
                  usage,
                  usageLink: null,
                  isFetchingUsage: false,
                  fetchingUsageFailed: false,
                  usageFetchErrorMessage: null,
                },
              ],
        error: null,
        isError: false,
        isFetching: false,
      });

      const { findAllByRole, getByText } = renderWithTheme(
        <IAEndpointSummaryTable endpoints={[endpoint]} />
      );

      const headers = await findAllByRole('columnheader');
      const cells = await findAllByRole('cell');
      const columns = [
        { label: 'Endpoint name', className: classes.endpointName },
        { label: 'Region', className: classes.region },
        { label: 'Buckets', className: classes.buckets },
        { label: 'Action', className: classes.action },
      ];

      expect(headers).toHaveLength(columns.length);
      expect(cells).toHaveLength(columns.length);

      columns.forEach(({ label, className }, index) => {
        expect(headers[index]).toHaveTextContent(label);
        expect(headers[index]).toHaveClass(className);
        expect(cells[index]).toHaveClass(className);
      });

      expect(cells[0]).toHaveTextContent(endpointName);
      expect(cells[1]).toHaveTextContent(regionLabel);
      expect(cells[2]).toHaveTextContent(String(usage ?? 'Data not available'));
      expect(getByText('Show buckets')).toHaveAttribute(
        'href',
        `/object-storage/buckets?regions=${endpoint.region}&endpoints=${endpoint.s3_endpoint}`
      );
    }
  );
});
