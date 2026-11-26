import { type Stream, streamStatus, streamType } from '@linode/api-v4';
import {
  useAllStreamsQuery,
  useAllVPNGatewaysQuery,
  useRegionsQuery,
} from '@linode/queries';
import { useIsGeckoEnabled } from '@linode/shared';
import {
  Autocomplete,
  Box,
  CircleProgress,
  ErrorState,
  Notice,
  Paper,
  Typography,
} from '@linode/ui';
import Grid from '@mui/material/Grid';
import { styled, type Theme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useFlags } from 'launchdarkly-react-client-sdk';
import React, { useEffect, useMemo, useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { DebouncedSearchTextField } from 'src/components/DebouncedSearchTextField';
import { sortData } from 'src/components/OrderBy';
import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { MIN_PAGE_SIZE } from 'src/components/PaginationFooter/PaginationFooter.constants';
import { RegionSelect } from 'src/components/RegionSelect/RegionSelect';
import { Table } from 'src/components/Table';
import {
  areArraysDifferent,
  getPendoPageId,
  renderOptionsWithPendo,
} from 'src/features/Delivery/deliveryUtils';
import { StreamFormVPNGatewayTableContent } from 'src/features/Delivery/Streams/StreamForm/VPNGateways/StreamFormVPNGatewayTableContent';

import type {
  AutocompleteBooleanOption,
  FormMode,
} from 'src/features/Delivery/Shared/types';
import type { OrderByKeys } from 'src/features/Delivery/Streams/StreamForm/Clusters/StreamFormClustersTableContent';
import type {
  ExtendedVPNGateway,
  StreamAndDestinationFormType,
} from 'src/features/Delivery/Streams/StreamForm/types';

const controlPaths = {
  isAutoAddAllClustersEnabled:
    'stream.details.is_auto_add_all_clusters_enabled',
  vpnGatewayIds: 'stream.details.vpn_gateway_ids',
  streamType: 'stream.type',
} as const;

interface StreamFormVPNGatewaysProps {
  mode: FormMode;
  streamId?: number;
}

const logGenerationOptions: AutocompleteBooleanOption[] = [
  { label: 'Enabled', value: true },
  { label: 'Disabled', value: false },
];

export const StreamFormVPNGateways = (props: StreamFormVPNGatewaysProps) => {
  const { mode, streamId } = props;
  const { control, formState, setValue } =
    useFormContext<StreamAndDestinationFormType>();

  const [type, vpnGatewayIds] = useWatch({
    control,
    name: [controlPaths.streamType, controlPaths.vpnGatewayIds],
  });

  const vpnGatewayStreamsFilter = {
    '+or': [{ type: streamType.VPNGW_IPSec }, { type: streamType.VPNGW_BGP }],
  };

  const xsDown = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'));
  const { gecko2 } = useFlags();
  const { isGeckoLAEnabled } = useIsGeckoEnabled(gecko2?.enabled, gecko2?.la);
  const { data: regions = [] } = useRegionsQuery();
  const {
    data: vpnGateways,
    isLoading: isLoadingVPNGateways,
    error: errorVPNGateways,
  } = useAllVPNGatewaysQuery();
  const {
    data: vpnStreams = [],
    isLoading: isLoadingStreams,
    error: errorStreams,
  } = useAllStreamsQuery({}, vpnGatewayStreamsFilter);

  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [orderBy, setOrderBy] = useState<OrderByKeys>('label');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(MIN_PAGE_SIZE);
  const [searchText, setSearchText] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [logGenerationFilter, setLogGenerationFilter] = useState<boolean>();

  const pendoPageId = getPendoPageId('stream', mode);
  const pendoIdPrefix = `${pendoPageId} VPN Gateways-`;
  const loggingStatusOptionsWithPendo: AutocompleteBooleanOption[] =
    logGenerationOptions.map((option) => ({
      ...option,
      pendoId: `${pendoPageId} VPN Gateways Logging-${option.label}`,
    }));

  const visibleRegions = useMemo(() => {
    const clusterRegions = new Set(vpnGateways?.map(({ region }) => region));
    return regions.filter(({ id }) => clusterRegions.has(id));
  }, [vpnGateways, regions]);

  const mappedVPNGateways: ExtendedVPNGateway[] = useMemo(() => {
    const regionMap = new Map(regions.map(({ id, label }) => [id, label]));

    return (
      vpnGateways?.map((vpnGateway) => ({
        ...vpnGateway,
        regionLabel: regionMap.get(vpnGateway.region)
          ? `${regionMap.get(vpnGateway.region)} (${vpnGateway.region})`
          : vpnGateway.region,
      })) ?? []
    );
  }, [vpnGateways, regions]);

  const vpnGatewaysIdsWithLogsEnabled = useMemo(
    () =>
      mappedVPNGateways
        ?.filter((vpnGateway) =>
          type === streamType.VPNGW_IPSec
            ? vpnGateway?.logs?.ipsec_enabled
            : vpnGateway?.logs?.bgp_enabled
        )
        .map(({ id }) => id),
    [mappedVPNGateways, type]
  );

  // Check for vpn gateways that no longer have log generation enabled and remove them from cluster_ids
  useEffect(() => {
    if (!isLoadingVPNGateways) {
      const selectedVpnGatewaysIds = vpnGatewayIds ?? [];
      const filteredClusterIds = selectedVpnGatewaysIds.filter((id) =>
        vpnGatewaysIdsWithLogsEnabled?.includes(id)
      );

      const nextValue = filteredClusterIds || [];

      if (areArraysDifferent(selectedVpnGatewaysIds, nextValue)) {
        setValue(controlPaths.vpnGatewayIds, nextValue);
      }
    }
  }, [
    isLoadingVPNGateways,
    vpnGatewayIds,
    setValue,
    vpnGatewaysIdsWithLogsEnabled,
  ]);

  const streamsByVPNGatewayId = useMemo(() => {
    const map = new Map<number, Stream[]>();

    vpnStreams
      .filter(({ status }) => status !== streamStatus.Failed)
      .filter(({ id }) => id !== streamId)
      .forEach((stream) => {
        stream.details?.vpn_gateway_ids?.forEach((vpnGatewayId) => {
          if (!map.has(vpnGatewayId)) {
            map.set(vpnGatewayId, []);
          }
          map.get(vpnGatewayId)!.push(stream);
        });
      });

    return map;
  }, [vpnStreams, streamId]);

  const handleOrderChange = (newOrderBy: OrderByKeys) => {
    if (orderBy === newOrderBy) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setOrderBy(newOrderBy);
      setOrder('asc');
    }
  };

  const filteredVPNGateways = useMemo(() => {
    return !searchText && !regionFilter && logGenerationFilter === undefined
      ? mappedVPNGateways
      : mappedVPNGateways.filter((vpnGateway) => {
          const lowerSearch = searchText.toLowerCase();
          const vpnGatewayEnabled =
            (type === streamType.VPNGW_IPSec
              ? vpnGateway?.logs?.ipsec_enabled
              : vpnGateway?.logs?.bgp_enabled) ?? false;

          let result = true;

          if (searchText) {
            result =
              vpnGateway.label.toLowerCase().includes(lowerSearch) ||
              vpnGateway.region.toLowerCase().includes(lowerSearch) ||
              (vpnGatewayEnabled ? 'enabled' : 'disabled').includes(
                lowerSearch
              );
          }

          if (result && regionFilter) {
            result = vpnGateway.region === regionFilter;
          }

          if (result && logGenerationFilter !== undefined) {
            result = vpnGatewayEnabled === logGenerationFilter;
          }

          return result;
        });
  }, [searchText, regionFilter, logGenerationFilter, mappedVPNGateways, type]);

  const sortedAndFilteredVPNGateways = useMemo(
    () => sortData<ExtendedVPNGateway>(orderBy, order)(filteredVPNGateways),
    [orderBy, order, filteredVPNGateways]
  );

  // Paginate vpn gateways
  const maxPage = Math.max(
    1,
    Math.ceil((sortedAndFilteredVPNGateways?.length || 0) / pageSize)
  );
  const safePage = Math.min(page, maxPage);

  if (safePage !== page) {
    setPage(safePage);
  }

  const indexOfFirstVPNGatewayInPage = (safePage - 1) * pageSize;
  const indexOfLastVPNGatewayInPage = indexOfFirstVPNGatewayInPage + pageSize;
  const paginatedVPNGateways = sortedAndFilteredVPNGateways.slice(
    indexOfFirstVPNGatewayInPage,
    indexOfLastVPNGatewayInPage
  );

  return (
    <Paper>
      <Typography variant="h2">VPN Gateways</Typography>
      {isLoadingVPNGateways || isLoadingStreams ? (
        <CircleProgress
          size="md"
          style={{ display: 'block', margin: 'auto' }}
        />
      ) : errorVPNGateways ? (
        <ErrorState errorText="There was an error retrieving your VPN gateways. Please reload and try again." />
      ) : errorStreams ? (
        <ErrorState errorText="There was an error retrieving streams. Please reload and try again." />
      ) : (
        <>
          <Typography sx={{ mt: 2 }}>
            Select the VPN Gateways to send audit logs to the configured
            destination. Logging must be enabled before a VPN gateway can be
            selected. Use the toggle in the <b>Logging Status</b> column to
            enable or disable logging.
          </Typography>
          <StyledGrid
            sx={{
              alignItems: 'center',
              display: 'flex',
              flexWrap: xsDown ? 'wrap' : 'nowrap',
              gap: 3,
              justifyContent: 'space-between',
              flex: '1 1 auto',
              mt: 2,
            }}
          >
            <DebouncedSearchTextField
              clearable
              containerProps={{
                sx: {
                  width: '40%',
                },
              }}
              debounceTime={250}
              hideLabel
              inputProps={{
                'data-pendo-id': `${pendoIdPrefix}Search`,
              }}
              label="Search"
              onSearch={(value) => setSearchText(value)}
              placeholder="Search for a vpn gateway"
              value={searchText}
            />
            <StyledSelectsWrapper>
              <RegionSelect
                currentCapability={undefined}
                isGeckoLAEnabled={isGeckoLAEnabled}
                label=""
                onChange={(_, region) => {
                  setRegionFilter(region?.id ?? '');
                }}
                placeholder="Select a Region"
                regionFilter="core"
                regions={visibleRegions ?? []}
                sx={{
                  width: '160px !important',
                }}
                value={regionFilter}
              />
              <Autocomplete
                label=""
                onChange={(_, option: AutocompleteBooleanOption | null) =>
                  setLogGenerationFilter(option?.value)
                }
                options={loggingStatusOptionsWithPendo}
                placeholder="Logging Status"
                renderOption={renderOptionsWithPendo}
                sx={{
                  width: '160px !important',
                }}
                textFieldProps={{
                  inputProps: {
                    'data-pendo-id': `${pendoIdPrefix}Logging Status`,
                  },
                }}
              />
            </StyledSelectsWrapper>
          </StyledGrid>
          <Box sx={{ mt: 2 }}>
            {formState.errors.stream?.details?.vpn_gateway_ids?.message && (
              <Notice
                text={
                  formState.errors.stream?.details?.vpn_gateway_ids?.message
                }
                variant="error"
              />
            )}
            <Table data-testid="vpn-gateways-table">
              <Controller
                control={control}
                name={controlPaths.vpnGatewayIds}
                render={({ field }) => (
                  <StreamFormVPNGatewayTableContent
                    field={field}
                    idsWithLogsEnabled={vpnGatewaysIdsWithLogsEnabled}
                    onOrderChange={handleOrderChange}
                    order={order}
                    orderBy={orderBy}
                    streamsByVPNGatewayId={streamsByVPNGatewayId}
                    streamType={type}
                    vpnGateways={paginatedVPNGateways}
                  />
                )}
              />
            </Table>
            <PaginationFooter
              count={sortedAndFilteredVPNGateways?.length || 0}
              eventCategory="VPN Gateways Table"
              handlePageChange={setPage}
              handleSizeChange={setPageSize}
              page={safePage}
              pageSize={pageSize}
            />
          </Box>
        </>
      )}
    </Paper>
  );
};

const StyledGrid = styled(Grid)(({ theme }) => ({
  '& .MuiAutocomplete-root > .MuiBox-root': {
    display: 'flex',

    '& > .MuiBox-root': {
      margin: '0',

      '& > .MuiInputLabel-root': {
        margin: 0,
        marginRight: theme.spacingFunction(12),
      },
    },
  },
}));

const StyledSelectsWrapper = styled('div')({
  display: 'flex',
  gap: '20px',

  '& .MuiAutocomplete-root [data-testid="inputLabelWrapper"] ': {
    width: 0,
  },
});
