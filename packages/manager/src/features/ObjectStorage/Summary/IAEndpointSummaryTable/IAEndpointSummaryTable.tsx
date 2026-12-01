import {
  TableBody,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react';
import React, { useEffect, useState } from 'react';

import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';

import { EmptyState } from '../../shared/components/EmptyState/EmptyState';
import { Table } from '../../shared/components/Table/Table';
import { IAEndpointSummaryRow } from './IAEndpointSummaryRow/IAEndpointSummaryRow';
import classes from './IAEndpointSummaryTable.module.css';

import type { ObjectStorageEndpoint } from '@linode/api-v4';

interface Props {
  endpoints: ObjectStorageEndpoint[];
}

const PAGE_SIZE = 10;

export const IAEndpointSummaryTable = ({ endpoints }: Props) => {
  const [page, setPage] = useState(1);
  const [paginatedEndpoints, setPaginatedEndpoints] = useState<
    ObjectStorageEndpoint[]
  >([]);

  useEffect(() => {
    const offset = PAGE_SIZE * (page - 1);

    if (endpoints.length <= offset) {
      setPage(Math.max(page - 1, 1));
    } else {
      setPaginatedEndpoints(endpoints.slice(offset, offset + PAGE_SIZE));
    }
  }, [endpoints, page]);

  const isEmptyTable = endpoints.length === 0;
  const isPaginationShown = endpoints.length > PAGE_SIZE;

  return (
    <>
      <Table>
        <TableHead>
          <TableRow
            headerbackground="var(--token-component-table-header-nested-background)"
            headerborder
          >
            <TableHeaderCell className={classes.endpointName}>
              Endpoint name
            </TableHeaderCell>
            <TableHeaderCell className={classes.region}>Region</TableHeaderCell>
            <TableHeaderCell className={classes.buckets}>
              Buckets
            </TableHeaderCell>
            <TableHeaderCell className={classes.action}>Action</TableHeaderCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {!isEmptyTable ? (
            paginatedEndpoints.map((endpoint) => {
              return (
                <IAEndpointSummaryRow
                  endpoint={endpoint}
                  key={endpoint.s3_endpoint}
                />
              );
            })
          ) : (
            <EmptyState message="No endpoints to display" />
          )}
        </TableBody>
      </Table>

      {isPaginationShown && (
        <PaginationFooter
          count={endpoints.length}
          eventCategory="IA Endpoints Table"
          fixedSize={true}
          handlePageChange={setPage}
          handleSizeChange={() => {}}
          page={page}
          pageSize={PAGE_SIZE}
          sx={{ padding: 0, border: 'none' }}
        />
      )}
    </>
  );
};
