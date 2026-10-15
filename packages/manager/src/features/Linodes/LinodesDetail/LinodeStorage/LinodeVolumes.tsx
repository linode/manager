import {
  Table,
  TableBody,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@akamai/cds-components/react/Table';
import {
  useLinodeQuery,
  useLinodeVolumesQuery,
  useRegionsQuery,
} from '@linode/queries';
import { Box, Button, Paper, Typography } from '@linode/ui';
import { Hidden } from '@linode/ui';
import { useParams } from '@tanstack/react-router';
import * as React from 'react';

import { useIsBlockStorageEncryptionFeatureEnabled } from 'src/components/Encryption/utils';
import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableRowError } from 'src/components/TableRowError/TableRowError';
import { TableRowLoading } from 'src/components/TableRowLoading/TableRowLoading';
import { usePermissions } from 'src/features/IAM/hooks/usePermissions';
import { LinodeVolumeAddDrawer } from 'src/features/Volumes/LinodeVolumeAttachment/LinodeVolumeAddDrawer';
import { CloneVolumeDrawer } from 'src/features/Volumes/VolumeActions/CloneVolumeDrawer/CloneVolumeDrawer';
import { DeleteVolumeDialog } from 'src/features/Volumes/VolumeActions/DeleteVolumeDialog';
import { DetachVolumeDialog } from 'src/features/Volumes/VolumeActions/DetachVolumeDialog';
import { EditVolumeDrawer } from 'src/features/Volumes/VolumeActions/EditVolumeDrawer/EditVolumeDrawer';
import { ManageTagsDrawer } from 'src/features/Volumes/VolumeActions/ManageTagsDrawer/ManageTagsDrawer';
import { ResizeVolumeDrawer } from 'src/features/Volumes/VolumeActions/ResizeVolumeDrawer';
import { VolumeDetailsDrawer } from 'src/features/Volumes/VolumeActions/VolumeDetailsDrawer';
import { VolumeTableRow } from 'src/features/Volumes/VolumesTable/VolumeTableRow';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';

import type { Volume } from '@linode/api-v4';

export const preferenceKey = 'linode-volumes';

type OrderDirection = 'asc' | 'desc';

export const LinodeVolumes = () => {
  const { linodeId } = useParams({ from: '/linodes/$linodeId' });
  const id = Number(linodeId);

  const { data: linode } = useLinodeQuery(id);
  const { data: linodePermissions } = usePermissions(
    'linode',
    ['update_linode'],
    linode?.id
  );

  const { handleOrderChange, order, orderBy } = useOrderV2({
    initialRoute: {
      defaultOrder: {
        order: 'desc',
        orderBy: 'label',
      },
      from: '/linodes/$linodeId/storage',
    },
    preferenceKey: `${preferenceKey}-order`,
    prefix: preferenceKey,
  });

  const filter = {
    ['+order']: order,
    ['+order_by']: orderBy,
  };

  const pagination = usePaginationV2({
    currentRoute: '/linodes/$linodeId/storage',
    initialPage: 1,
    preferenceKey,
  });

  const regions = useRegionsQuery().data ?? [];

  const { data, error, isLoading } = useLinodeVolumesQuery(
    id,
    {
      page: pagination.page,
      page_size: pagination.pageSize,
    },
    filter
  );

  const { isBlockStorageEncryptionFeatureEnabled } =
    useIsBlockStorageEncryptionFeatureEnabled();

  const [isManageTagsDrawerOpen, setisManageTagsDrawerOpen] =
    React.useState(false);
  const [selectedVolumeId, setSelectedVolumeId] = React.useState<number>();
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = React.useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = React.useState(false);
  const [isResizeDrawerOpen, setIsResizeDrawerOpen] = React.useState(false);
  const [isCloneDrawerOpen, setIsCloneDrawerOpen] = React.useState(false);
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = React.useState(false);
  const [isDetachDialogOpen, setIsDetachDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);

  const selectedVolume = data?.data.find((v) => v.id === selectedVolumeId);

  const handleDetach = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsDetachDialogOpen(true);
  };

  const handleDelete = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsDeleteDialogOpen(true);
  };

  const handleDetails = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsDetailsDrawerOpen(true);
  };

  const handleEdit = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsEditDrawerOpen(true);
  };

  const handleManageTags = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setisManageTagsDrawerOpen(true);
  };

  const handleResize = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsResizeDrawerOpen(true);
  };

  const handleClone = (volume: Volume) => {
    setSelectedVolumeId(volume.id);
    setIsCloneDrawerOpen(true);
  };

  const handleCreateVolume = () => {
    setIsCreateDrawerOpen(true);
  };

  const region = regions.find((thisRegion) => thisRegion.id === linode?.region);

  if (!region?.capabilities.includes('Block Storage')) {
    return null;
  }

  const numColumns = isBlockStorageEncryptionFeatureEnabled ? 6 : 5; // @TODO BSE: set colSpan for <TableRowEmpty /> to 6 once BSE is fully rolled out

  const renderTableContent = () => {
    if (isLoading) {
      return (
        <TableRowLoading
          columns={numColumns}
          responsive={{
            3: { xsDown: true },
          }}
          rows={1}
        />
      );
    } else if (error) {
      return <TableRowError colSpan={6} message={error[0].reason} />;
    } else if (data?.results === 0) {
      return (
        <TableRowEmpty colSpan={numColumns} message="No Volumes to display." />
      );
    } else if (data) {
      return data.data.map((volume) => {
        return (
          <VolumeTableRow
            handlers={{
              handleAttach: () => null,
              handleClone: () => handleClone(volume),
              handleDelete: () => handleDelete(volume),
              handleDetach: () => handleDetach(volume),
              handleDetails: () => handleDetails(volume),
              handleEdit: () => handleEdit(volume),
              handleManageTags: () => handleManageTags(volume),
              handleResize: () => handleResize(volume),
              handleUpgrade: () => null,
            }}
            isBlockStorageEncryptionFeatureEnabled={
              isBlockStorageEncryptionFeatureEnabled
            }
            isDetailsPageRow
            key={volume.id}
            linodeCapabilities={linode?.capabilities}
            volume={volume}
          />
        );
      });
    }

    return null;
  };

  return (
    <Box>
      <Paper
        sx={{
          alignItems: 'center',
          display: 'flex',
          justifyContent: 'space-between',
          pl: 2,
          pr: 0.5,
          py: 0.5,
        }}
      >
        <Typography variant="h3">Volumes</Typography>
        <Button
          buttonType="primary"
          disabled={!linodePermissions?.update_linode}
          onClick={handleCreateVolume}
          tooltipText={
            !linodePermissions?.update_linode
              ? 'You do not have permission to create or attach a volume to this Linode.'
              : undefined
          }
        >
          Add Volume
        </Button>
      </Paper>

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

              <Hidden xsDown>
                <TableHeaderCell style={{ width: '35%' }}>
                  File System Path
                </TableHeaderCell>
              </Hidden>

              {isBlockStorageEncryptionFeatureEnabled && (
                <TableHeaderCell
                  style={{ textWrap: 'nowrap', flex: '0 1 15%' }}
                >
                  Encryption
                </TableHeaderCell>
              )}

              <TableHeaderCell style={{ maxWidth: 40 }} />
            </TableRow>
          </TableHead>
          <TableBody>{renderTableContent()}</TableBody>
        </Table>
      </div>

      <PaginationFooter
        count={data?.results ?? 0}
        eventCategory="Volumes Table"
        handlePageChange={pagination.handlePageChange}
        handleSizeChange={pagination.handlePageSizeChange}
        page={pagination.page}
        pageSize={pagination.pageSize}
      />

      {linode && (
        <LinodeVolumeAddDrawer
          linode={linode}
          onClose={() => setIsCreateDrawerOpen(false)}
          open={isCreateDrawerOpen}
          openDetails={handleDetails}
        />
      )}
      <VolumeDetailsDrawer
        onClose={() => setIsDetailsDrawerOpen(false)}
        open={isDetailsDrawerOpen}
        volume={selectedVolume}
      />
      <EditVolumeDrawer
        onClose={() => setIsEditDrawerOpen(false)}
        open={isEditDrawerOpen}
        volume={selectedVolume}
      />
      <ManageTagsDrawer
        onClose={() => setisManageTagsDrawerOpen(false)}
        open={isManageTagsDrawerOpen}
        volume={selectedVolume}
      />
      <ResizeVolumeDrawer
        onClose={() => setIsResizeDrawerOpen(false)}
        open={isResizeDrawerOpen}
        volume={selectedVolume}
      />
      <CloneVolumeDrawer
        onClose={() => setIsCloneDrawerOpen(false)}
        open={isCloneDrawerOpen}
        volume={selectedVolume}
      />
      <DetachVolumeDialog
        onClose={() => setIsDetachDialogOpen(false)}
        open={isDetachDialogOpen}
        volume={selectedVolume}
      />
      <DeleteVolumeDialog
        onClose={() => setIsDeleteDialogOpen(false)}
        open={isDeleteDialogOpen}
        volume={selectedVolume}
      />
    </Box>
  );
};
