import { TableCell, TableRow } from '@akamai/cds-components/react';
import React from 'react';

import { useQuotasWithUsageQuery } from 'src/features/Account/Quotas/hooks/useQuotasWithUsageQuery';
import { objectStorageQuotaService } from 'src/features/Account/Quotas/quotaServices';
import { CircleProgress } from 'src/features/ObjectStorage/shared/components/CircleProgress/CircleProgress';
import { Link } from 'src/features/ObjectStorage/shared/components/Link/Link';

import classes from '../IAEndpointSummaryTable.module.css';

import type { ObjectStorageEndpoint } from '@linode/api-v4';

interface Props {
  endpoint: ObjectStorageEndpoint;
}

export const IAEndpointSummaryRow = ({ endpoint }: Props) => {
  const service = objectStorageQuotaService();

  const { data: quotasWithUsage, isFetching: isFetchingQuotas } =
    useQuotasWithUsageQuery({
      service,
      scope: 'obj-endpoint',
      scopeValue: endpoint.s3_endpoint,
      enabled: Boolean(endpoint),
      quotaTypes: ['obj-buckets'],
    });

  const isLoading =
    isFetchingQuotas ||
    quotasWithUsage?.some((quotaWithUsage) => quotaWithUsage.isFetchingUsage);

  const bucketsQuotaWithUsage = quotasWithUsage.find(({ quota }) =>
    quota.quota_id.startsWith('obj-buckets')
  );

  const renderLoading = () => {
    return (
      <CircleProgress
        size="small"
        style={{ height: '100%', margin: 0, justifyContent: 'start' }}
      />
    );
  };

  return (
    <TableRow hoverable zebra>
      <TableCell className={classes.endpointName}>
        {endpoint.s3_endpoint}
      </TableCell>
      <TableCell className={classes.region}>{endpoint.region_label}</TableCell>
      <TableCell className={classes.buckets}>
        {isLoading
          ? renderLoading()
          : (bucketsQuotaWithUsage?.usage ?? 'Data not available')}
      </TableCell>
      <TableCell className={classes.action}>
        <Link
          to={`/object-storage/buckets?regions=${endpoint.region}&endpoints=${endpoint.s3_endpoint}`}
        >
          Show buckets
        </Link>
      </TableCell>
    </TableRow>
  );
};
