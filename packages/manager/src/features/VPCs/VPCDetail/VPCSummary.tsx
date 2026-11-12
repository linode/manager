import { splitAt, truncate } from '@akamai/compute-ui-core/formatting';
import { useRegionsQuery } from '@linode/queries';
import { Box, LinkButton, Typography } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import { EntityHeader } from 'src/components/EntityHeader/EntityHeader';
import { ShowMore } from 'src/components/ShowMore/ShowMore';
import { useFlags } from 'src/hooks/useFlags';

import { useVPCPermissions } from '../permissions/useVPCPermissions';
import { getUniqueResourcesFromSubnets } from '../utils';
import {
  StyledActionButton,
  StyledBox,
  StyledDescriptionBox,
  StyledSummaryBox,
  StyledSummaryTextTypography,
} from './VPCDetail.styles';

import type { VPC, VPCIPv4Range } from '@linode/api-v4';

type VPCSummaryProps = {
  isVPCCustomRoutingEnabled: boolean;
  vpc: VPC;
};

type SummaryItem = {
  label: string;
  value: React.ReactNode;
};

const MAX_VISIBLE_IPV4_RANGES = 2;

const VPCIPv4RangesList = ({ ipv4 }: { ipv4: VPCIPv4Range[] }) => {
  const [visible, overflow] = splitAt(MAX_VISIBLE_IPV4_RANGES, ipv4);

  return (
    <>
      {visible.map((range) => range.range).join(', ')}{' '}
      {overflow.length > 0 && (
        <ShowMore
          ariaItemType="tags"
          items={overflow}
          render={(items) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {items.map((range) => (
                <span key={range.range}>{range.range}</span>
              ))}
            </div>
          )}
        />
      )}
    </>
  );
};

export const VPCSummary = ({
  vpc,
  isVPCCustomRoutingEnabled,
}: VPCSummaryProps) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const flags = useFlags();
  const { data: regions } = useRegionsQuery();

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVPCPermissions('vpc', ['update_vpc', 'delete_vpc'], vpc.id);

  const canUpdateVPC = permissions.update_vpc;
  const canDeleteVPC = permissions.delete_vpc;

  const [showFullDescription, setShowFullDescription] = React.useState(false);

  const regionLabel =
    regions?.find((region) => region.id === vpc.region)?.label ?? vpc.region;
  const numResources = getUniqueResourcesFromSubnets(vpc.subnets);

  const description =
    vpc.description.length <= 150 || showFullDescription
      ? vpc.description
      : truncate(vpc.description, 150);

  const descriptionContent = (
    <>
      {description}{' '}
      {vpc.description.length > 150 && (
        <LinkButton
          data-testid="show-description-button"
          onClick={() => setShowFullDescription((show) => !show)}
          sx={{ fontSize: '0.875rem' }}
        >
          Read {showFullDescription ? 'Less' : 'More'}
        </LinkButton>
      )}
    </>
  );

  const subnets: SummaryItem = {
    label: 'Subnets',
    value: vpc.subnets.length,
  };
  const resources: SummaryItem = { label: 'Resources', value: numResources };
  const region: SummaryItem = { label: 'Region', value: regionLabel };
  const vpcId: SummaryItem = { label: 'VPC ID', value: vpc.id };
  const created: SummaryItem = { label: 'Created', value: vpc.created };
  const updated: SummaryItem = { label: 'Updated', value: vpc.updated };
  const vpcType: SummaryItem = {
    label: 'VPC Type',
    value: vpc.vpc_type === 'rdma' ? 'RDMA' : 'Regular',
  };
  const ipv4Ranges: SummaryItem = {
    label: 'VPC IPv4 Ranges',
    value: vpc.ipv4?.length ? (
      <VPCIPv4RangesList ipv4={vpc.ipv4} />
    ) : (
      'RFC 1918 (default)'
    ),
  };

  const summaryData: SummaryItem[][] = isVPCCustomRoutingEnabled
    ? [
        [subnets, resources, vpcId],
        [region, created, updated],
        [
          ...(flags.nitro?.enabled ? [vpcType, ipv4Ranges] : []),
          ...(vpc.description
            ? [{ label: 'Description', value: descriptionContent }]
            : []),
        ],
      ].filter((column) => column.length > 0)
    : [
        [subnets, resources],
        ...(flags.nitro?.enabled ? [[vpcType, ipv4Ranges]] : []),
        [region, vpcId],
        [created, updated],
      ];

  const handleEditVPC = () => {
    navigate({
      params: { action: 'edit', vpcId: vpc.id },
      to: '/vpcs/$vpcId/detail/$action',
    });
  };

  const handleDeleteVPC = () => {
    navigate({
      params: { action: 'delete', vpcId: vpc.id },
      to: '/vpcs/$vpcId/detail/$action',
    });
  };

  return (
    <>
      <EntityHeader>
        <Box>
          <Typography
            sx={(theme) => ({
              color: theme.textColors.headlineStatic,
              font: theme.font.bold,
              fontSize: '1rem',
              padding: '6px 16px',
            })}
          >
            Summary
          </Typography>
        </Box>

        <Box display="flex" justifyContent="end">
          <StyledActionButton
            disabled={isPermissionsLoading || !canUpdateVPC}
            onClick={handleEditVPC}
            tooltipText={
              !isPermissionsLoading && !canUpdateVPC
                ? 'You do not have permission to edit this VPC.'
                : undefined
            }
          >
            Edit
          </StyledActionButton>

          <StyledActionButton
            disabled={isPermissionsLoading || !canDeleteVPC}
            onClick={handleDeleteVPC}
            tooltipText={
              !isPermissionsLoading && !canDeleteVPC
                ? 'You do not have permission to delete this VPC.'
                : undefined
            }
          >
            Delete
          </StyledActionButton>
        </Box>
      </EntityHeader>

      <StyledBox>
        {isVPCCustomRoutingEnabled ? (
          <Box
            data-qa-vpc-summary
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: 'repeat(3, minmax(0, 1fr))',
              },
              gap: 3,
              width: '100%',
            }}
          >
            {summaryData.map((column) => (
              <Box
                key={column[0].label}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  minWidth: 0,
                }}
              >
                {column.map((item) => (
                  <Box key={item.label} sx={{ minWidth: 0 }}>
                    <Typography sx={{ color: 'text.secondary' }}>
                      {item.label}
                    </Typography>
                    <Typography
                      sx={{
                        font: theme.font.bold,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        ) : (
          <>
            <StyledSummaryBox data-qa-vpc-summary display="flex" flex={1}>
              {summaryData.map((column) => (
                <Box key={column[0].label} paddingRight={6}>
                  {column.map((item) => (
                    <StyledSummaryTextTypography key={item.label}>
                      <span style={{ font: theme.font.bold }}>
                        {item.label}
                      </span>{' '}
                      {item.value}
                    </StyledSummaryTextTypography>
                  ))}
                </Box>
              ))}
            </StyledSummaryBox>

            {vpc.description.length > 0 && (
              <StyledDescriptionBox display="flex" flex={1}>
                <Typography>
                  <span style={{ font: theme.font.bold, paddingRight: 8 }}>
                    Description
                  </span>{' '}
                </Typography>
                <Typography
                  sx={{
                    overflowWrap: 'anywhere',
                    wordBreak: 'normal',
                  }}
                >
                  {descriptionContent}
                </Typography>
              </StyledDescriptionBox>
            )}
          </>
        )}
      </StyledBox>
    </>
  );
};
