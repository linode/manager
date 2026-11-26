import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { streamStatus } from '@linode/api-v4';
import {
  useAllStreamsQuery,
  useStreamsQuery,
  useStreamsQuotasQuery,
  useUpdateStreamMutation,
} from '@linode/queries';
import { CircleProgress, ErrorState, Hidden, Paper } from '@linode/ui';
import { TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { enqueueSnackbar } from 'notistack';
import * as React from 'react';

import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { Table } from 'src/components/Table';
import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableSortCell } from 'src/components/TableSortCell';
import {
  getStreamPayloadDetails,
  isStreamCreationLimitReached,
  useACLPLogsFlags,
} from 'src/features/Delivery/deliveryUtils';
import { DeliveryTabHeader } from 'src/features/Delivery/Shared/DeliveryTabHeader/DeliveryTabHeader';
import { streamStatusOptions } from 'src/features/Delivery/Shared/types';
import {
  STREAMS_TABLE_DEFAULT_ORDER,
  STREAMS_TABLE_DEFAULT_ORDER_BY,
  STREAMS_TABLE_PREFERENCE_KEY,
} from 'src/features/Delivery/Streams/constants';
import { DeleteStreamDialog } from 'src/features/Delivery/Streams/DeleteStreamDialog';
import { StreamsLandingEmptyState } from 'src/features/Delivery/Streams/StreamsLandingEmptyState';
import { StreamTableRow } from 'src/features/Delivery/Streams/StreamTableRow';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';

import type { StreamHandlers } from './StreamActionMenu';
import type { Stream } from '@linode/api-v4';

export const StreamsLanding = () => {
  const { auditLogEventCategoriesEnabled } = useACLPLogsFlags();
  const navigate = useNavigate();
  const streamsUrl = '/logs/delivery/streams';

  const [deleteDialogOpen, setDeleteDialogOpen] =
    React.useState<boolean>(false);
  const [deleteStreamSelection, setDeleteStreamSelection] = React.useState<
    Stream | undefined
  >();

  const search = useSearch({
    from: '/logs/delivery/streams',
    shouldThrow: false,
  });
  const pagination = usePaginationV2({
    currentRoute: streamsUrl,
    preferenceKey: STREAMS_TABLE_PREFERENCE_KEY,
  });

  const { handleOrderChange, order, orderBy } = useOrderV2({
    initialRoute: {
      defaultOrder: {
        order: STREAMS_TABLE_DEFAULT_ORDER,
        orderBy: STREAMS_TABLE_DEFAULT_ORDER_BY,
      },
      from: streamsUrl,
    },
    preferenceKey: `streams-order`,
  });

  const { mutateAsync: updateStream } = useUpdateStreamMutation();

  const { data: allStreams } = useAllStreamsQuery();
  const { data: streamsQuotas } = useStreamsQuotasQuery();

  const isStreamCreationLimitReachedStatus = React.useMemo(() => {
    return isStreamCreationLimitReached(streamsQuotas, allStreams);
  }, [allStreams, streamsQuotas]);

  const filter = {
    ['+order']: order,
    ['+order_by']: orderBy,
    ...(search?.label !== undefined && {
      label: { '+contains': search?.label },
    }),
    ...(search?.status !== undefined && {
      status: search?.status,
    }),
  };

  const {
    data: streams,
    isLoading,
    error,
    isFetching,
  } = useStreamsQuery(
    {
      page: pagination.page,
      page_size: pagination.pageSize,
    },
    filter
  );

  const onSearch = (label: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        label: label ? label : undefined,
      }),
      to: streamsUrl,
    });
  };

  const onSelect = (status: string) => {
    navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        status: status ? status : undefined,
      }),
      to: streamsUrl,
    });
  };

  const navigateToCreate = () => {
    navigate({ to: '/logs/delivery/streams/create' });
  };

  if (error) {
    const isAccessError = error.some(({ reason }) => reason === 'Unauthorized');

    return (
      <ErrorState
        errorText={
          isAccessError
            ? "You don't have permission to view streams. Contact your account administrator to request access."
            : 'There was an error retrieving your streams. Please reload and try again.'
        }
      />
    );
  }

  if (isLoading) {
    return <CircleProgress />;
  }

  if (streams?.results === 0 && !search?.status && !search?.label) {
    return <StreamsLandingEmptyState navigateToCreate={navigateToCreate} />;
  }

  const handleEdit = ({ id }: Stream) => {
    navigate({ to: `/logs/delivery/streams/${id}/summary` });
  };

  const openDeleteDialog = (stream: Stream) => {
    setDeleteStreamSelection(stream);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
  };

  const handleDisableOrEnable = ({
    id,
    destinations,
    details,
    label,
    status,
    type,
  }: Stream) => {
    updateStream({
      id,
      destinations: destinations.map(({ id: destinationId }) => destinationId),
      details: getStreamPayloadDetails(
        type,
        details,
        auditLogEventCategoriesEnabled
      ),
      label,
      status:
        status === streamStatus.Active
          ? streamStatus.Inactive
          : streamStatus.Active,
    })
      .then(() => {
        return enqueueSnackbar(
          `${label} ${status === streamStatus.Active ? 'deactivated' : 'activated'}`,
          {
            variant: 'success',
          }
        );
      })
      .catch((error) => {
        return enqueueSnackbar(
          getAPIErrorOrDefault(
            error,
            `There was an issue ${status === streamStatus.Active ? 'deactivating' : 'activating'} your stream`
          )[0].reason,
          {
            variant: 'error',
          }
        );
      });
  };

  const handlers: StreamHandlers = {
    onDisableOrEnable: handleDisableOrEnable,
    onEdit: handleEdit,
    onDelete: openDeleteDialog,
  };

  return (
    <Paper>
      <DeliveryTabHeader
        disabledCreateButton={isStreamCreationLimitReachedStatus}
        disabledCreateButtonTooltipText={
          isStreamCreationLimitReachedStatus
            ? 'You have reached the maximum number of allowed streams.'
            : undefined
        }
        entity="Stream"
        onButtonClick={navigateToCreate}
        onSearch={onSearch}
        onSelect={onSelect}
        searchValue={search?.label ?? ''}
        selectList={streamStatusOptions}
        selectValue={search?.status}
      />
      {isFetching ? (
        <CircleProgress />
      ) : (
        <>
          <Table>
            <TableHead>
              <TableRow>
                <TableSortCell
                  active={orderBy === 'label'}
                  direction={order}
                  handleClick={handleOrderChange}
                  label="label"
                  sx={{
                    width: '30%',
                    maxWidth: '30%',
                  }}
                >
                  Name
                </TableSortCell>
                <TableSortCell
                  active={orderBy === 'type'}
                  direction={order}
                  handleClick={handleOrderChange}
                  label="type"
                >
                  Stream Type
                </TableSortCell>
                <TableSortCell
                  active={orderBy === 'status'}
                  direction={order}
                  handleClick={handleOrderChange}
                  label="status"
                >
                  Status
                </TableSortCell>
                <TableSortCell
                  active={orderBy === 'id'}
                  direction={order}
                  handleClick={handleOrderChange}
                  label="id"
                >
                  ID
                </TableSortCell>
                <Hidden mdDown>
                  <TableCell>Destination Type</TableCell>
                </Hidden>
                <Hidden lgDown>
                  <TableSortCell
                    active={orderBy === 'updated'}
                    direction={order}
                    handleClick={handleOrderChange}
                    label="updated"
                  >
                    Last Modified
                  </TableSortCell>
                </Hidden>
                <Hidden lgDown>
                  <TableSortCell
                    active={orderBy === 'updated_by'}
                    direction={order}
                    handleClick={handleOrderChange}
                    label="updated_by"
                  >
                    Last Modified By
                  </TableSortCell>
                </Hidden>
                <TableCell sx={{ width: '5%' }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {streams?.data.map((stream) => (
                <StreamTableRow key={stream.id} stream={stream} {...handlers} />
              ))}
              {streams?.results === 0 && <TableRowEmpty colSpan={8} />}
            </TableBody>
          </Table>
          <PaginationFooter
            count={streams?.results || 0}
            eventCategory="Streams Table"
            handlePageChange={pagination.handlePageChange}
            handleSizeChange={pagination.handlePageSizeChange}
            page={pagination.page}
            pageSize={pagination.pageSize}
          />
          <DeleteStreamDialog
            onClose={closeDeleteDialog}
            open={deleteDialogOpen}
            stream={deleteStreamSelection}
          />
        </>
      )}
    </Paper>
  );
};
