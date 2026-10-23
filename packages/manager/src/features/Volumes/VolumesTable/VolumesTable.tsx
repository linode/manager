import {
  Table,
  TableBody,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react/Table';
import { useVolumesQuery } from '@linode/queries';
import { getAPIFilterFromQuery } from '@linode/search';
import React from 'react';

import { useIsBlockStorageEncryptionFeatureEnabled } from 'src/components/Encryption/utils';
import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';

import { EmptyState } from '../shared/components/EmptyState';
import { ErrorState } from '../shared/components/ErrorState';
import { useVolumeActionHandlers } from '../shared/hooks/useVolumeActionHandlers';
import { VolumeTableRow } from './VolumeTableRow';

import type { Filter } from '@linode/api-v4';

type OrderDirection = 'asc' | 'desc';

export interface VolumesTableProps {
  ordering: {
    handleOrderChange: (orderBy: string, order: 'asc' | 'desc') => void;
    order: 'asc' | 'desc';
    orderBy: string;
  };
  pagination: {
    handlePageChange: (page: number) => void;
    handlePageSizeChange: (pageSize: number) => void;
    page: number;
    pageSize: number;
  };
  searchQuery?: string;
}

export const VolumesTable = (props: VolumesTableProps) => {
  const { ordering, pagination, searchQuery } = props;
  const { handleOrderChange, order, orderBy } = ordering;

  const { getActionHandlers } = useVolumeActionHandlers('/volumes/$volumeId');

  const { filter: searchFilter } = getAPIFilterFromQuery(searchQuery, {
    searchableFieldsWithoutOperator: ['label', 'tags'],
  });

  const filter: Filter = {
    ['+order']: order,
    ['+order_by']: orderBy,
    ...searchFilter,
  };

  const { data: volumes, error } = useVolumesQuery(
    {
      page: pagination.page,
      page_size: pagination.pageSize,
    },
    filter
  );

  const { isBlockStorageEncryptionFeatureEnabled } =
    useIsBlockStorageEncryptionFeatureEnabled();

  return (
    <>
      <div style={{ overflowX: 'auto', width: '100%', margin: 0 }}>
        <Table
          style={
            {
              border: '1px solid var(--token-alias-border-normal)',
              marginTop: '10px',
              minWidth: '800px',
              '--token-component-table-header-outlined-border':
                'var(--token-component-table-row-border)',
            } as React.CSSProperties
          }
        >
          <TableHead>
            <TableRow
              headerbackground="var(--token-component-table-header-nested-background)"
              headerborder
            >
              <TableHeaderCell
                onSort={({ detail }) =>
                  handleOrderChange('label', detail as OrderDirection)
                }
                sortable
                sorted={orderBy === 'label' ? order : undefined}
                style={{ flex: '0 1 25%' }}
              >
                Label
              </TableHeaderCell>

              <TableHeaderCell
                onSort={({ detail }) =>
                  handleOrderChange('status', detail as OrderDirection)
                }
                sortable
                sorted={orderBy === 'status' ? order : undefined}
                style={{ flex: '0 1 12%' }}
              >
                Status
              </TableHeaderCell>

              <TableHeaderCell>Region</TableHeaderCell>

              <TableHeaderCell
                onSort={({ detail }) =>
                  handleOrderChange('size', detail as OrderDirection)
                }
                sortable
                sorted={orderBy === 'size' ? order : undefined}
                style={{ flex: '0 1 12%' }}
              >
                Size
              </TableHeaderCell>

              <TableHeaderCell style={{ flex: '0 1 15%' }}>
                Attached To
              </TableHeaderCell>

              {isBlockStorageEncryptionFeatureEnabled && (
                <TableHeaderCell style={{ flex: '0 1 15%' }}>
                  Encryption
                </TableHeaderCell>
              )}

              <TableHeaderCell style={{ maxWidth: 40 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {searchQuery && error && (
              <ErrorState errorText={error[0].reason} isTransparent={false} />
            )}
            {volumes?.data.length === 0 && (
              <EmptyState message="No volume found" />
            )}
            {volumes?.data.map((volume) => (
              <VolumeTableRow
                handlers={getActionHandlers(volume.id)}
                isBlockStorageEncryptionFeatureEnabled={
                  isBlockStorageEncryptionFeatureEnabled
                }
                key={volume.id}
                volume={volume}
              />
            ))}
          </TableBody>
        </Table>
      </div>

      <PaginationFooter
        count={volumes?.results ?? 0}
        eventCategory="Volumes Table"
        handlePageChange={pagination.handlePageChange}
        handleSizeChange={pagination.handlePageSizeChange}
        page={pagination.page}
        pageSize={pagination.pageSize}
      />
    </>
  );
};
