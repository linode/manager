import { Badge, Tab, Tabs } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { useVPCQuery } from '@linode/queries';
import {
  Box,
  CircleProgress,
  ErrorState,
  NotFound,
  Typography,
} from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import { useMatchRoute, useNavigate, useParams } from '@tanstack/react-router';
import * as React from 'react';

import { DismissibleBanner } from 'src/components/DismissibleBanner/DismissibleBanner';
import { DocumentTitleSegment } from 'src/components/DocumentTitle';
import { LandingHeader } from 'src/components/LandingHeader';
import { LKE_ENTERPRISE_AUTOGEN_VPC_WARNING } from 'src/features/Kubernetes/constants';
import {
  VPC_DETAILS_ROUTE,
  VPC_DOCS_LINK,
  VPC_LABEL,
  VPC_ROUTING_TABLE_ROUTE,
} from 'src/features/VPCs/constants';

import { useTabs } from '../hooks/useTabs';
import {
  getIsVPCLKEEnterpriseCluster,
  useIsVPCCustomRoutingEnabled,
} from '../utils';
import { VPCDeleteDialog } from '../VPCLanding/VPCDeleteDialog';
import { VPCEditDrawer } from '../VPCLanding/VPCEditDrawer';
import { VPCRoutingTable } from './CustomRouteTables/VPCRoutingTable';
import { VPCSubnetsTable } from './VPCSubnetsTable';
import { VPCSummary } from './VPCSummary';

import type { TabsElement } from '@akamai/cds-components/react';

const VPCDetail = () => {
  const params = useParams({ strict: false });
  const { vpcId } = params;
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const theme = useTheme();

  const isRoutingTableRoute = Boolean(
    matchRoute({ fuzzy: true, to: VPC_ROUTING_TABLE_ROUTE })
  );

  const {
    data: vpc,
    error,
    isFetching: isFetchingVPC,
    isLoading,
  } = useVPCQuery(Number(vpcId) || -1, Boolean(vpcId));

  const { isLoading: isVPCCustomRoutingLoading, isVPCCustomRoutingEnabled } =
    useIsVPCCustomRoutingEnabled();

  const tabsRef = React.useRef<TabsElement>(null);

  const { tabs, tabIndex, handleTabChange } = useTabs(
    [
      {
        title: `Subnets (${vpc?.subnets.length ?? 0})`,
        to: VPC_DETAILS_ROUTE,
      },
      {
        hide: !isVPCCustomRoutingEnabled,
        title: 'VPC Route Table',
        to: VPC_ROUTING_TABLE_ROUTE,
      },
    ],
    tabsRef
  );

  const onCloseVPCDrawer = () => {
    navigate({
      params: { vpcId: vpc?.id ?? -1 },
      to: '/vpcs/$vpcId',
    });
  };

  if (isLoading || (isRoutingTableRoute && isVPCCustomRoutingLoading)) {
    return <CircleProgress />;
  }

  if (isRoutingTableRoute && !isVPCCustomRoutingEnabled) {
    return <NotFound />;
  }

  if (!vpc || error) {
    return (
      <ErrorState errorText="There was a problem retrieving your VPC. Please try again." />
    );
  }
  const isVPCLKEEnterpriseCluster = getIsVPCLKEEnterpriseCluster(vpc);

  const subnetsSection = (
    <>
      {!isVPCCustomRoutingEnabled && (
        <Box
          padding={`${theme.spacingFunction(16)} ${theme.spacingFunction(8)}`}
          sx={(theme) => ({
            [theme.breakpoints.up('lg')]: {
              paddingLeft: 0,
            },
          })}
        >
          <Typography sx={{ fontSize: '1rem' }} variant="h2">
            Subnets ({vpc.subnets.length})
          </Typography>
        </Box>
      )}
      <VPCSubnetsTable
        isVPCLKEEnterpriseCluster={isVPCLKEEnterpriseCluster}
        vpcId={vpc.id}
        vpcRegion={vpc.region}
        vpcType={vpc.vpc_type}
      />
    </>
  );

  return (
    <>
      <DocumentTitleSegment segment={vpc.label} />
      <LandingHeader
        breadcrumbProps={{
          crumbOverrides: [
            {
              label: VPC_LABEL,
              position: 1,
            },
          ],
          labelOptions: { noCap: true },
          pathname: `/vpcs/${vpc.label}`,
        }}
        docsLabel="Docs"
        docsLink={VPC_DOCS_LINK}
      />
      <VPCSummary
        isVPCCustomRoutingEnabled={isVPCCustomRoutingEnabled}
        vpc={vpc}
      />

      <VPCDeleteDialog
        isFetching={isFetchingVPC}
        onClose={onCloseVPCDrawer}
        open={params.action === 'delete'}
        vpc={vpc}
        vpcError={error}
      />
      <VPCEditDrawer
        isFetching={isFetchingVPC}
        onClose={onCloseVPCDrawer}
        open={params.action === 'edit'}
        vpc={vpc}
        vpcError={error}
      />
      {isVPCLKEEnterpriseCluster && (
        <DismissibleBanner
          bgcolor={theme.palette.background.paper}
          preferenceKey={`vpc-${vpc.id}`}
          spacingTop={24}
          style={{ padding: '8px 16px' }}
          variant="info"
        >
          <Typography>{LKE_ENTERPRISE_AUTOGEN_VPC_WARNING}</Typography>
        </DismissibleBanner>
      )}

      {isVPCCustomRoutingEnabled && (
        <Tabs
          border={false}
          onTabsChange={(e) => handleTabChange(e.detail.index)}
          ref={tabsRef}
          style={{ marginTop: Spacing.S20 }}
          tabMaxWidth={250}
        >
          {tabs.map((tab, index) => (
            <Tab
              active={index === tabIndex || undefined}
              key={String(tab.to)}
              label={tab.title}
            >
              <span slot="tab-header">
                {tab.title}
                {tab.to === VPC_ROUTING_TABLE_ROUTE && (
                  <Badge style={{ marginLeft: Spacing.S8 }} type="new" />
                )}
              </span>
            </Tab>
          ))}
        </Tabs>
      )}

      {isRoutingTableRoute ? (
        <VPCRoutingTable vpcId={vpc.id} />
      ) : (
        subnetsSection
      )}
    </>
  );
};

export default VPCDetail;
