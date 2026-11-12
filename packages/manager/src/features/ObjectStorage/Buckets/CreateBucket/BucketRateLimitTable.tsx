import {
  FormField,
  FormLabel,
  RadioButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from '@akamai/cds-components/react';
import React from 'react';

import { Link } from 'src/components/Link';
import { SupportLink } from 'src/components/SupportLink';
import { InfoTooltip } from 'src/features/ObjectStorage/shared/components/InfoTooltip/InfoTooltip';

import classes from './BucketRateLimitTable.module.css';

import type { ObjectStorageEndpointTypes } from '@linode/api-v4';

/**
 * TODO: [IMPORTANT NOTE]: This component is currently using static data until
 * and API endpoint is available to return rate limits for
 * each endpoint type.
 */

interface BucketRateLimitTableProps {
  endpointType?: ObjectStorageEndpointTypes;
}

const tableHeaders = ['Limits', 'GET', 'PUT', 'LIST', 'DELETE', 'OTHER'];
const tableData = ({ endpointType }: BucketRateLimitTableProps) => {
  const isE3 = endpointType === 'E3';

  return [
    {
      checked: true,
      id: '1',
      label: 'Default',
      values: ['2,000', '500', '100', '200', '400'],
    },
    {
      checked: false,
      id: '2',
      label: 'Maximum',
      values: [
        isE3 ? '20,000' : '5,000',
        isE3 ? '2,000' : '1,000',
        isE3 ? '400' : '200',
        isE3 ? '400' : '200',
        isE3 ? '1,000' : '800',
      ],
    },
  ];
};

export const BucketRateLimitTable = ({
  endpointType,
}: BucketRateLimitTableProps) => {
  if (endpointType == 'IA0') {
    return null;
  }

  const isGen2EndpointType = endpointType === 'E2' || endpointType === 'E3';

  return (
    <FormField
      labelPosition="top"
      style={{
        padding: 0,
        paddingTop: 'var(--token-global-spacing-s12)',
      }}
    >
      <FormLabel>
        <div
          data-testid="bucketRateLimit"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--token-global-spacing-s4)',
          }}
        >
          Bucket Rate Limits
          <InfoTooltip>
            Bucket rate limits specify the maximum requests per second (RPS) for
            an endpoint. Understand{' '}
            <a
              href="https://techdocs.akamai.com/cloud-computing/docs/object-storage-product-limits#per-bucket-rate-limits"
              rel="noopener noreferrer"
              target={'_blank'}
            >
              bucket rate limits
            </a>
            .
          </InfoTooltip>
        </div>
      </FormLabel>
      <p
        className={classes.description}
        style={{
          marginBottom: isGen2EndpointType
            ? undefined
            : 'var(--token-global-spacing-s12)',
        }}
      >
        {isGen2EndpointType ? (
          <>
            Specifies the maximum requests per second (RPS) for a bucket.
            <br />
            To increase it,{' '}
            <SupportLink
              text="open a support ticket"
              title="Request to Increase Bucket Rate Limits"
            />
            .
          </>
        ) : (
          <>
            This endpoint type supports up to 750 requests per second (RPS).
            <br />
            Understand{' '}
            <Link to="https://techdocs.akamai.com/cloud-computing/docs/object-storage-product-limits#optimize-to-avoid-rate-limiting">
              bucket rate limits
            </Link>
            .
          </>
        )}
      </p>

      {isGen2EndpointType && (
        <Table
          className={classes.table}
          data-testid="bucket-rate-limit-table"
          style={{ whiteSpace: 'nowrap' }}
        >
          <TableHead>
            <TableRow headerborder={true}>
              {tableHeaders.map((header, index) => {
                return (
                  <TableCell
                    className={classes.headerCell}
                    key={`${index}-${header}`}
                    role="columnheader"
                  >
                    {header}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            {tableData({ endpointType }).map((row) => (
              <TableRow key={row.id} rowborder={true}>
                <TableCell>
                  <RadioButton
                    checked={row.checked}
                    className={classes.limitChoice}
                    readonly
                    value={row.id}
                  >
                    {row.label}
                  </RadioButton>
                </TableCell>
                {row.values.map((value, index) => {
                  return (
                    <TableCell key={`${index}-${value}`}>{value}</TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </FormField>
  );
};
