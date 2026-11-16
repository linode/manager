import {
  useLinodeQuery,
  useSubnetQuery,
  useSubnetsQuery,
} from '@linode/queries';
import {
  Box,
  Button,
  CircleProgress,
  ErrorState,
  TooltipIcon,
} from '@linode/ui';
import { Hidden } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearch,
} from '@tanstack/react-router';
import { useSnackbar } from 'notistack';
import * as React from 'react';

import { CollapsibleTable } from 'src/components/CollapsibleTable/CollapsibleTable';
import { DebouncedSearchTextField } from 'src/components/DebouncedSearchTextField';
import { Link } from 'src/components/Link';
import { PaginationFooter } from 'src/components/PaginationFooter/PaginationFooter';
import { Table } from 'src/components/Table';
import { TableBody } from 'src/components/TableBody';
import { TableCell } from 'src/components/TableCell';
import { TableHead } from 'src/components/TableHead';
import { TableRow } from 'src/components/TableRow';
import { TableRowEmpty } from 'src/components/TableRowEmpty/TableRowEmpty';
import { TableSortCell } from 'src/components/TableSortCell';
import { PowerActionsDialog } from 'src/features/Linodes/PowerActionsDialogOrDrawer';
import { useVPCPermissions } from 'src/features/VPCs/permissions/useVPCPermissions';
import { SubnetActionMenu } from 'src/features/VPCs/VPCDetail/SubnetActionMenu';
import { useIsGpuRdmaPlanEnabled } from 'src/hooks/useIsGpuRdmaPlanEnabled';
import { useIsNATGatewaysEnabled } from 'src/hooks/useIsNATGatewaysEnabled';
import { useOrderV2 } from 'src/hooks/useOrderV2';
import { usePaginationV2 } from 'src/hooks/usePaginationV2';
import { useVPCDualStack } from 'src/hooks/useVPCDualStack';

import { SUBNET_ACTION_PATH } from '../constants';
import { VPC_DETAILS_ROUTE } from '../constants';
import { getUniqueResourcesFromSubnet } from '../utils';
import { SubnetAssignLinodesDrawer } from './SubnetAssignLinodesDrawer';
import { SubnetCreateDrawer } from './SubnetCreateDrawer';
import { SubnetDatabasesTable } from './SubnetDatabasesTable';
import { SubnetDeleteDialog } from './SubnetDeleteDialog';
import { SubnetEditDrawer } from './SubnetEditDrawer';
import { SubnetLinodeRow, SubnetLinodeTableRowHead } from './SubnetLinodeRow';
import {
  SubnetNodeBalancerRow,
  SubnetNodebalancerTableRowHead,
} from './SubnetNodebalancerRow';
import { SubnetRDMALinodeRow } from './SubnetRDMALinodeRow';
import { SubnetUnassignLinodesDrawer } from './SubnetUnassignLinodesDrawer';
import { SubnetUnassignNATGatewayDialog } from './SubnetUnassignNATGatewayDialog';

import type { Linode } from '@linode/api-v4/lib/linodes/types';
import type { Subnet, VPCType } from '@linode/api-v4/lib/vpcs/types';
import type { TableItem } from 'src/components/CollapsibleTable/CollapsibleTable';
import type { Action } from 'src/features/Linodes/PowerActionsDialogOrDrawer';

interface Props {
  isVPCLKEEnterpriseCluster: boolean;
  vpcId: number;
  vpcRegion: string;
  vpcType?: VPCType;
}

const preferenceKey = 'vpc-subnets';

export const VPCSubnetsTable = (props: Props) => {
  const {
    isVPCLKEEnterpriseCluster,
    vpcId,
    vpcRegion,
    vpcType = 'regular',
  } = props;
  const theme = useTheme();
  const { enqueueSnackbar } = useSnackbar();

  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const location = useLocation();
  const { isGpuRdmaPlanEnabled } = useIsGpuRdmaPlanEnabled();

  const [linodePowerAction, setLinodePowerAction] = React.useState<
    Action | undefined
  >();

  const { handleOrderChange, order, orderBy } = useOrderV2({
    initialRoute: {
      defaultOrder: {
        order: 'asc',
        orderBy: 'label',
      },
      from: VPC_DETAILS_ROUTE,
    },
    preferenceKey: `${preferenceKey}-order`,
  });

  const search = useSearch({
    from: VPC_DETAILS_ROUTE,
  });
  const { query } = search;

  const { isDualStackEnabled } = useVPCDualStack();

  const { isNATGatewaysEnabled } = useIsNATGatewaysEnabled();
  const NAT_INFO_TOOLTIP_TEXT = `The NAT Gateway assigned to this subnet. The numbers in parentheses show the gateway's currently allocated ports out of its maximum capacity.`;

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVPCPermissions('vpc', ['create_vpc_subnet'], vpcId, vpcId !== undefined);
  const canCreateSubnet = permissions.create_vpc_subnet;
  const showCreateSubnetDenied = !isPermissionsLoading && !canCreateSubnet;

  const pagination = usePaginationV2({
    currentRoute: VPC_DETAILS_ROUTE,
    preferenceKey,
    searchParams: (prev) => ({
      ...prev,
      query: search.query,
    }),
  });

  const filter = {
    ['+order']: order,
    ['+order_by']: orderBy,
  };

  const generateSubnetsXFilter = (searchText: string) => {
    if (searchText === '') {
      return filter;
    }
    return {
      '+or': [
        {
          label: { '+contains': searchText },
        },
        {
          id: { '+contains': searchText },
        },
      ],
      ...filter,
    };
  };

  const {
    data: subnets,
    error,
    isLoading,
  } = useSubnetsQuery(
    vpcId,
    {
      page: pagination.page,
      page_size: pagination.pageSize,
    },
    generateSubnetsXFilter(query ?? '')
  );

  const {
    data: selectedSubnet,
    isFetching: isFetchingSubnet,
    error: selectedSubnetError,
  } = useSubnetQuery(
    vpcId,
    params.subnetId ?? -1,
    !!params.vpcId && !!params.subnetId
  );

  const {
    data: selectedLinode,
    isFetching: isFetchingLinode,
    error: selectedLinodeError,
  } = useLinodeQuery(params.linodeId ?? -1, !!params.linodeId);

  const handleSearch = (searchText: string) => {
    navigate({
      params: { vpcId },
      search: (prev) => ({
        ...prev,
        page: undefined,
        query: searchText || undefined,
      }),
      to: VPC_DETAILS_ROUTE,
    });
  };

  const onCloseSubnetDrawer = () => {
    navigate({
      params: { vpcId },
      to: VPC_DETAILS_ROUTE,
    });
  };

  const handleSubnetCreate = () => {
    navigate({ params: { vpcId }, to: '/vpcs/$vpcId/subnets/create' });
  };

  const handleSubnetDelete = (subnet: Subnet) => {
    navigate({
      params: { subnetAction: 'delete', subnetId: subnet.id, vpcId },
      to: SUBNET_ACTION_PATH,
    });
  };

  const handleSubnetEdit = (subnet: Subnet) => {
    navigate({
      params: { subnetAction: 'edit', subnetId: subnet.id, vpcId },
      to: SUBNET_ACTION_PATH,
    });
  };

  const handleSubnetUnassignLinodes = (subnet: Subnet) => {
    navigate({
      params: { subnetAction: 'unassign', subnetId: subnet.id, vpcId },
      to: SUBNET_ACTION_PATH,
    });
  };

  const handleSubnetUnassignNATGateway = (subnet: Subnet) => {
    navigate({
      params: {
        subnetAction: 'unassign-natgateway',
        subnetId: subnet.id,
        vpcId,
      },
      to: SUBNET_ACTION_PATH,
    });
  };

  const handleSubnetUnassignLinode = (linode: Linode, subnet: Subnet) => {
    navigate({
      params: {
        linodeAction: 'unassign',
        linodeId: linode.id,
        subnetId: subnet.id,
        vpcId,
      },
      to: '/vpcs/$vpcId/subnets/$subnetId/linodes/$linodeId/$linodeAction',
    });
  };

  const handleSubnetAssignLinodes = (subnet: Subnet) => {
    navigate({
      params: { subnetAction: 'assign', subnetId: subnet.id, vpcId },
      to: SUBNET_ACTION_PATH,
    });
  };

  const handlePowerActionsLinode = (
    linode: Linode,
    action: Action,
    subnet: Subnet
  ) => {
    setLinodePowerAction(action);
    navigate({
      params: {
        linodeAction: 'power-action',
        linodeId: linode.id,
        subnetId: subnet.id ?? selectedSubnet?.id ?? -1,
        vpcId,
      },
      to: '/vpcs/$vpcId/subnets/$subnetId/linodes/$linodeId/$linodeAction',
    });
  };

  // If the user initiates a history -/+ to complete a linode action and the linode
  // is no longer assigned to the subnet, push navigation to the vpc's detail page
  React.useEffect(() => {
    if (
      params.linodeAction &&
      selectedLinode &&
      selectedSubnet &&
      !selectedSubnet?.linodes.some((linode) => linode.id === selectedLinode.id)
    ) {
      navigate({
        params: { vpcId },
        to: VPC_DETAILS_ROUTE,
      });
      enqueueSnackbar(`Linode ${selectedLinode.label} not found in subnet`, {
        variant: 'error',
      });
    }
  }, [
    selectedSubnet,
    vpcId,
    navigate,
    params.linodeAction,
    selectedLinode,
    enqueueSnackbar,
  ]);

  if (isLoading) {
    return <CircleProgress />;
  }

  if (!subnets || error) {
    return (
      <ErrorState errorText="There was a problem retrieving your subnets. Please try again." />
    );
  }

  const SubnetTableRowHead = (
    <TableRow>
      <TableSortCell
        active={orderBy === 'label'}
        direction={order}
        handleClick={handleOrderChange}
        label="label"
        sx={(theme) => ({
          [theme.breakpoints.down('sm')]: {
            width: '50%',
          },
          width: '24%',
        })}
      >
        Subnet
      </TableSortCell>
      <Hidden smDown>
        <TableSortCell
          active={orderBy === 'id'}
          direction={order}
          handleClick={handleOrderChange}
          label="id"
          sx={{ width: '10%' }}
        >
          Subnet ID
        </TableSortCell>
      </Hidden>
      <TableCell sx={{ width: '18%' }}>
        Subnet {isDualStackEnabled ? 'IPv4' : 'IP'} Range
      </TableCell>
      {isDualStackEnabled && <TableCell>Subnet IPv6 Range</TableCell>}
      {isNATGatewaysEnabled && (
        <TableCell>
          NAT Gateway
          <TooltipIcon
            status="info"
            text={NAT_INFO_TOOLTIP_TEXT}
            tooltipPosition="top"
          />
        </TableCell>
      )}
      <Hidden smDown>
        <TableCell sx={{ width: '10%' }}>Resources</TableCell>
      </Hidden>
      <TableCell />
    </TableRow>
  );

  const getTableItems = (): TableItem[] => {
    return subnets.data.map((subnet) => {
      const uniqueResourcesFromSubnet = getUniqueResourcesFromSubnet(subnet);

      const OuterTableCells = (
        <>
          <Hidden smDown>
            <TableCell>{subnet.id}</TableCell>
          </Hidden>
          <TableCell>{subnet.ipv4}</TableCell>
          {isDualStackEnabled && (
            <TableCell>{subnet.ipv6?.[0]?.range ?? '—'}</TableCell>
          )}
          {isNATGatewaysEnabled && (
            <TableCell>
              {subnet.natgateway?.id ? (
                <Link
                  data-pendo-id="VPC Details Subnets NAT Gateway"
                  to={`/natgateways/${subnet.natgateway.id}`}
                >
                  {subnet.natgateway.label}
                </Link>
              ) : (
                <span>—</span>
              )}
            </TableCell>
          )}
          <Hidden smDown>
            <TableCell>
              {uniqueResourcesFromSubnet.numUniqueResources}
            </TableCell>
          </Hidden>
          <TableCell actionCell>
            <SubnetActionMenu
              handleAssignLinodes={handleSubnetAssignLinodes}
              handleDelete={handleSubnetDelete}
              handleEdit={handleSubnetEdit}
              handleUnassignLinodes={handleSubnetUnassignLinodes}
              handleUnassignNATGateway={handleSubnetUnassignNATGateway}
              numUniqueResources={uniqueResourcesFromSubnet.numUniqueResources}
              subnet={subnet}
              vpcId={vpcId}
            />
          </TableCell>
        </>
      );

      const InnerTable = (
        <>
          {vpcType !== 'rdma' && (
            <Table aria-label="Linode" size="small" striped={false}>
              <TableHead
                style={{
                  color: theme.tokens.color.Neutrals.White,
                }}
              >
                {SubnetLinodeTableRowHead(isDualStackEnabled)}
              </TableHead>
              <TableBody>
                {uniqueResourcesFromSubnet.linodes.length > 0 ? (
                  uniqueResourcesFromSubnet.linodes.map((linodeInfo) => (
                    <SubnetLinodeRow
                      handlePowerActionsLinode={handlePowerActionsLinode}
                      handleUnassignLinode={handleSubnetUnassignLinode}
                      isVPCLKEEnterpriseCluster={isVPCLKEEnterpriseCluster}
                      key={linodeInfo.id}
                      linodeId={linodeInfo.id}
                      subnet={subnet}
                      subnetId={subnet.id}
                      subnetInterfaces={linodeInfo.interfaces}
                    />
                  ))
                ) : (
                  <TableRowEmpty
                    colSpan={isDualStackEnabled ? 8 : 6}
                    message="No Linodes"
                  />
                )}
              </TableBody>
            </Table>
          )}
          {uniqueResourcesFromSubnet.nodeBalancers.length > 0 && (
            <Table aria-label="NodeBalancers" size="small" striped={false}>
              <TableHead
                style={{
                  color: theme.tokens.color.Neutrals.White,
                }}
              >
                {SubnetNodebalancerTableRowHead}
              </TableHead>
              <TableBody>
                {uniqueResourcesFromSubnet.nodeBalancers.map((nb) => (
                  <SubnetNodeBalancerRow
                    key={nb.id}
                    nodeBalancerId={nb.id}
                    subnetId={subnet.id}
                  />
                ))}
              </TableBody>
            </Table>
          )}
          {subnet.databases?.length > 0 && (
            <SubnetDatabasesTable subnetDatabasesData={subnet.databases} />
          )}
          {isGpuRdmaPlanEnabled && vpcType === 'rdma' && (
            <Table aria-label="RDMA Interfaces" nested size="small">
              <TableHead
                style={{
                  color: theme.tokens.color.Neutrals.White,
                }}
              >
                <TableRow>
                  <TableCell sx={{ width: '50%' }}>
                    RDMA Interfaces (grouped by Linode)
                  </TableCell>
                  <TableCell>RDMA Interfaces</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {uniqueResourcesFromSubnet.linodes.length > 0 ? (
                  uniqueResourcesFromSubnet.linodes.map((linodeInfo) => (
                    <SubnetRDMALinodeRow
                      key={linodeInfo.id}
                      linodeId={linodeInfo.id}
                      numberOfInterfaces={linodeInfo.interfaces.length}
                      vpcId={vpcId}
                    />
                  ))
                ) : (
                  <TableRowEmpty colSpan={2} message="No RDMA Interfaces" />
                )}
              </TableBody>
            </Table>
          )}
        </>
      );

      return {
        InnerTable,
        OuterTableCells,
        id: subnet.id,
        label: subnet.label,
      };
    });
  };

  return (
    <>
      <Box display="flex" flexWrap="wrap" justifyContent="space-between">
        <DebouncedSearchTextField
          debounceTime={250}
          hideLabel
          isSearching={false}
          label="Filter Subnets by label or id"
          onSearch={handleSearch}
          placeholder="Filter Subnets by label or id"
          sx={{
            marginBottom: theme.spacingFunction(16),
            [theme.breakpoints.up('sm')]: {
              width: '416px',
            },
            width: '250px',
          }}
          value={query ?? ''}
        />
        <Button
          buttonType="primary"
          disabled={isPermissionsLoading || !canCreateSubnet}
          onClick={handleSubnetCreate}
          sx={{
            marginBottom: theme.spacingFunction(16),
          }}
          tooltipText={
            showCreateSubnetDenied
              ? 'You do not have permission to create a VPC subnet.'
              : undefined
          }
        >
          Create Subnet
        </Button>
      </Box>
      <SubnetCreateDrawer
        onClose={onCloseSubnetDrawer}
        open={location.pathname.includes('subnets/create')}
        vpcId={vpcId}
      />
      <CollapsibleTable
        TableItems={getTableItems()}
        TableRowEmpty={
          <TableRowEmpty colSpan={5} message="No Subnets are assigned." />
        }
        TableRowHead={SubnetTableRowHead}
      />
      <PaginationFooter
        count={subnets.results || 0}
        handlePageChange={pagination.handlePageChange}
        handleSizeChange={pagination.handlePageSizeChange}
        page={pagination.page}
        pageSize={pagination.pageSize}
      />
      <SubnetUnassignLinodesDrawer
        isFetching={isFetchingSubnet || isFetchingLinode}
        linodeError={selectedLinodeError}
        onClose={onCloseSubnetDrawer}
        open={
          params.subnetAction === 'unassign' ||
          params.linodeAction === 'unassign'
        }
        singleLinodeToBeUnassigned={selectedLinode}
        subnet={selectedSubnet}
        subnetError={selectedSubnetError}
        vpcId={vpcId}
      />
      <SubnetAssignLinodesDrawer
        isFetching={isFetchingSubnet}
        onClose={onCloseSubnetDrawer}
        open={params.subnetAction === 'assign'}
        subnet={selectedSubnet}
        subnetError={selectedSubnetError}
        vpcId={vpcId}
        vpcRegion={vpcRegion}
      />
      <SubnetDeleteDialog
        isFetching={isFetchingSubnet}
        onClose={onCloseSubnetDrawer}
        open={params.subnetAction === 'delete'}
        subnet={selectedSubnet}
        subnetError={selectedSubnetError}
        vpcId={vpcId}
      />
      <SubnetUnassignNATGatewayDialog
        isFetching={isFetchingSubnet}
        onClose={onCloseSubnetDrawer}
        open={params.subnetAction === 'unassign-natgateway'}
        subnet={selectedSubnet}
        subnetError={selectedSubnetError}
        vpcId={vpcId}
      />
      <SubnetEditDrawer
        isFetching={isFetchingSubnet}
        onClose={onCloseSubnetDrawer}
        open={params.subnetAction === 'edit'}
        subnet={selectedSubnet}
        subnetError={selectedSubnetError}
        vpcId={vpcId}
      />
      <PowerActionsDialog
        action={linodePowerAction ?? 'Reboot'}
        isFetching={isFetchingLinode}
        isOpen={params.linodeAction === 'power-action'}
        linodeId={selectedLinode?.id}
        linodeLabel={selectedLinode?.label}
        onClose={onCloseSubnetDrawer}
      />
    </>
  );
};
