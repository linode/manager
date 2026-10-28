import { convertMegabytesTo } from '@akamai/compute-ui-core/api';
import {
  useAllNodeBalancerConfigsQuery,
  useNodeBalancerQuery,
  useNodeBalancersFirewallsQuery,
  useNodebalancerUpdateMutation,
  useNodeBalancerVPCConfigsBetaQuery,
  useRegionsQuery,
  useVPCQuery,
} from '@linode/queries';
import { Paper, Typography } from '@linode/ui';
import { styled } from '@mui/material/styles';
import { useParams } from '@tanstack/react-router';
import * as React from 'react';

import { Link } from 'src/components/Link';
import { TagCell } from 'src/components/TagCell/TagCell';
import { IPAddress } from 'src/features/Linodes/LinodesLanding/IPAddress';
import { useNodeBalancerPermissions } from 'src/features/NodeBalancers/permissions/useNodeBalancerPermissions';
import { useKubernetesClusterQuery } from 'src/queries/kubernetes';

import { useIsNodebalancerVPCEnabled } from '../../utils';

export const SummaryPanel = () => {
  const { id } = useParams({
    from: '/nodebalancers/$id/summary',
  });
  const { data: nodebalancer } = useNodeBalancerQuery(Number(id), Boolean(id));
  const { data: configs } = useAllNodeBalancerConfigsQuery(Number(id));
  const { data: regions } = useRegionsQuery();
  const { data: attachedFirewallData } = useNodeBalancersFirewallsQuery(
    Number(id)
  );
  const linkText = attachedFirewallData?.data[0]?.label;
  const linkID = attachedFirewallData?.data[0]?.id;
  const region = regions?.find((r) => r.id === nodebalancer?.region);
  const { mutateAsync: updateNodeBalancer } = useNodebalancerUpdateMutation(
    Number(id)
  );
  const displayFirewallLink = !!attachedFirewallData?.data?.length;

  const { data: permissions, isLoading: isPermissionsLoading } =
    useNodeBalancerPermissions(
      'nodebalancer',
      ['update_nodebalancer'],
      Number(id)
    );

  const flags = useIsNodebalancerVPCEnabled();

  const { data: vpcConfig } = useNodeBalancerVPCConfigsBetaQuery(
    Number(id),
    flags.isNodebalancerVPCEnabled
  );

  // "/nodebalancers/:id/vpcs" returns both frontend and backend VPC configs,
  // but we only want to display the backend configs and
  // a nodebalancer can have only one backend VPC.
  const nbBackendVpcConfig =
    vpcConfig?.data.find((v) => v.purpose === 'backend') ?? null;

  const { data: vpcDetails } = useVPCQuery(
    Number(nbBackendVpcConfig?.vpc_id) || -1,
    Boolean(nbBackendVpcConfig?.vpc_id)
  );

  const subnets = vpcDetails?.subnets ?? [];

  const subnet = subnets.find((s) => s.id === nbBackendVpcConfig?.subnet_id);

  const subnetWithConfigData = {
    id: nbBackendVpcConfig?.subnet_id,
    label: subnet?.label ?? `Subnet ${nbBackendVpcConfig?.subnet_id}`,
    ipv4Range: nbBackendVpcConfig?.ipv4_range,
    ipv6Range: nbBackendVpcConfig?.ipv6_range,
  };

  // If we can't get the cluster (status === 'error'), we can assume it's been deleted
  const { status: clusterStatus } = useKubernetesClusterQuery({
    enabled: Boolean(nodebalancer?.lke_cluster),
    id: nodebalancer?.lke_cluster?.id ?? -1,
    options: {
      refetchOnMount: false,
      refetchOnReconnect: false,
      refetchOnWindowFocus: false,
      retry: false,
    },
  });

  const configPorts = configs?.reduce((acc, config) => {
    return [...acc, { configId: config.id, port: config.port }];
  }, []);

  const down = configs?.reduce((acc: number, config) => {
    return acc + config.nodes_status.down;
  }, 0); // add the downtime for each config together

  const up = configs?.reduce((acc: number, config) => {
    return acc + config.nodes_status.up;
  }, 0); // add the uptime for each config together

  if (!nodebalancer || !configs) {
    return null;
  }

  return (
    <StyledRootDiv>
      <StyledSummarySectionWrapper>
        <StyledSummarySection>
          <StyledTitle data-qa-title variant="h3">
            Details
          </StyledTitle>
          <StyledSection>
            <Typography data-qa-type variant="body1">
              <strong>Type: </strong>
              {nodebalancer.type === 'common' && 'Basic'}
              {nodebalancer.type === 'premium' && 'Premium'}
              {nodebalancer.type === 'premium_40gb' && 'Enterprise'}
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography data-qa-ports variant="body1">
              <strong>Ports: </strong>
              {configPorts?.length === 0 && 'None'}
              {configPorts?.map(({ configId, port }, i) => (
                <React.Fragment key={configId}>
                  <Link
                    accessibleAriaLabel={`Port ${port}`}
                    className="secondaryLink"
                    to={`/nodebalancers/${nodebalancer?.id}/configurations/${configId}`}
                  >
                    {port}
                  </Link>
                  {i < configPorts?.length - 1 ? ', ' : ''}
                </React.Fragment>
              ))}
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography variant="body1">
              <strong>Backend Status: </strong>
              {`${up} up, ${down} down`}
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography variant="body1">
              <strong>Transferred: </strong>
              {convertMegabytesTo(nodebalancer.transfer.total)}
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography style={{ wordBreak: 'break-word' }} variant="body1">
              <strong>Host Name: </strong>
              {nodebalancer.hostname || 'None'}
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography data-qa-region variant="body1">
              <strong>Region:</strong> {region?.label}
            </Typography>
          </StyledSection>
        </StyledSummarySection>
      </StyledSummarySectionWrapper>
      {nodebalancer.lke_cluster && (
        <StyledSummarySection>
          <StyledTitle data-qa-title variant="h3">
            LKE Cluster
          </StyledTitle>
          <StyledSection>
            <Typography data-qa-cluster variant="body1">
              <strong>Cluster: </strong>
              {clusterStatus === 'error' ? (
                <>
                  <span style={{ textDecoration: 'line-through' }}>
                    {nodebalancer.lke_cluster.label}
                  </span>
                  <span style={{ fontStyle: 'italic' }}> (deleted)</span>
                </>
              ) : (
                <Link
                  accessibleAriaLabel={`Cluster ${nodebalancer.lke_cluster.label}`}
                  to={`/kubernetes/clusters/${nodebalancer.lke_cluster.id}/summary`}
                >
                  {nodebalancer.lke_cluster.label}
                </Link>
              )}
            </Typography>
          </StyledSection>
        </StyledSummarySection>
      )}
      <StyledSummarySection>
        <StyledTitle data-qa-title variant="h3">
          Frontend Configuration
        </StyledTitle>
        <StyledSection>
          <Typography data-qa-frontend-type variant="body1">
            <strong>Type: </strong>
            {nodebalancer.frontend_address_type === 'public'
              ? 'Public'
              : nodebalancer.frontend_address_type === 'vpc'
                ? 'VPC'
                : ''}
          </Typography>
        </StyledSection>
        <StyledIPGrouping data-qa-ip>
          {nodebalancer?.ipv4 && (
            <StyledSection>
              <IPAddress ips={[nodebalancer?.ipv4]} isHovered={true} showMore />
            </StyledSection>
          )}
          {nodebalancer?.ipv6 && (
            <StyledSection>
              <IPAddress ips={[nodebalancer?.ipv6]} isHovered={true} />
            </StyledSection>
          )}
        </StyledIPGrouping>
      </StyledSummarySection>
      {flags.isNodebalancerVPCEnabled && nbBackendVpcConfig && (
        <StyledSummarySection>
          <StyledTitle
            data-qa-title
            sx={{ display: 'flex', justifyContent: 'space-between' }}
            variant="h3"
          >
            Backend Configuration - VPC
          </StyledTitle>
          <StyledSection>
            <Typography data-qa-ports variant="body1">
              <strong>VPC:</strong>{' '}
              <React.Fragment key={nbBackendVpcConfig.id}>
                <Link
                  accessibleAriaLabel={`VPC ${vpcDetails?.label}`}
                  className="secondaryLink"
                  to={`/vpcs/${nbBackendVpcConfig.vpc_id}`}
                >
                  {vpcDetails?.label}
                </Link>
              </React.Fragment>
            </Typography>
          </StyledSection>
          <StyledSection>
            <Typography style={{ wordBreak: 'break-word' }} variant="body1">
              <strong>Subnets:</strong>
            </Typography>

            {subnetWithConfigData && (
              <React.Fragment key={subnetWithConfigData.id}>
                <Typography
                  style={{
                    wordBreak: 'break-word',
                    marginTop: '8px',
                    marginBottom: '8px',
                  }}
                  variant="body1"
                >
                  {`${subnetWithConfigData.label}`}
                </Typography>
                <StyledIPGrouping data-qa-ip>
                  {subnetWithConfigData.ipv4Range && (
                    <StyledSection>
                      <IPAddress
                        ips={[subnetWithConfigData.ipv4Range]}
                        isHovered={true}
                        showMore
                      />
                    </StyledSection>
                  )}
                  {subnetWithConfigData.ipv6Range && (
                    <StyledSection>
                      <IPAddress
                        ips={[subnetWithConfigData.ipv6Range]}
                        isHovered={true}
                      />
                    </StyledSection>
                  )}
                </StyledIPGrouping>
              </React.Fragment>
            )}
          </StyledSection>
        </StyledSummarySection>
      )}
      {displayFirewallLink && (
        <StyledSummarySection>
          <StyledTitle data-qa-title variant="h3">
            Firewall
          </StyledTitle>
          <Typography data-qa-firewall variant="body1">
            <Link
              accessibleAriaLabel={`Firewall ${linkText}`}
              className="secondaryLink"
              to={`/firewalls/${linkID}`}
            >
              {linkText}
            </Link>
          </Typography>
        </StyledSummarySection>
      )}
      <StyledSummarySection>
        <StyledTitle data-qa-title variant="h3">
          Tags
        </StyledTitle>
        <TagCell
          disabled={isPermissionsLoading || !permissions.update_nodebalancer}
          entity="NodeBalancer"
          tags={nodebalancer?.tags}
          updateTags={(tags) => updateNodeBalancer({ tags })}
          view="panel"
        />
      </StyledSummarySection>
    </StyledRootDiv>
  );
};

const StyledRootDiv = styled('div', {
  label: 'StyledRootDiv',
})(({ theme }) => ({
  paddingTop: theme.spacing(),
}));

const StyledSummarySectionWrapper = styled('div', {
  label: 'StyledSummarySectionWrapper',
})(({ theme }) => ({
  [theme.breakpoints.up('md')]: {
    marginTop: theme.spacing(6),
  },
}));

const StyledSummarySection = styled(Paper, {
  label: 'StyledSummarySection',
})(({ theme }) => ({
  height: '93%',
  marginBottom: theme.spacing(2),
  padding: theme.spacing(2.5),
}));

const StyledTitle = styled(Typography, {
  label: 'StyledTitle',
})(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const StyledSection = styled('div', {
  label: 'StyledSection',
})(({ theme }) => ({
  marginBottom: theme.spacing(1),
  ...theme.typography.body1,
  '& .dif': {
    '& .chip': {
      position: 'absolute',
      right: -10,
      top: '-4px',
    },
    position: 'relative',
    width: 'auto',
  },
}));

const StyledIPGrouping = styled('div', {
  label: 'StyledIPGrouping',
})(() => ({
  display: 'flex',
  flexDirection: 'column',
  margin: '-2px 0 0 2px',
}));
