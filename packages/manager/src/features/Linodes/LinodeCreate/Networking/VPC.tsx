import { useAllVPCsQuery, useRegionQuery } from '@linode/queries';
import {
  Autocomplete,
  Box,
  Divider,
  Stack,
  TooltipIcon,
  Typography,
} from '@linode/ui';
import { LinkButton } from '@linode/ui';
import React, { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { PublicIPv4Access } from 'src/features/Linodes/LinodesDetail/LinodeNetworking/LinodeInterfaces/PublicIPv4Access';
import { PublicIPv6Access } from 'src/features/Linodes/LinodesDetail/LinodeNetworking/LinodeInterfaces/PublicIPv6Access';
import { VPCIPv4Address } from 'src/features/Linodes/LinodesDetail/LinodeNetworking/LinodeInterfaces/VPCIPv4Address';
import { VPCIPv6Address } from 'src/features/Linodes/LinodesDetail/LinodeNetworking/LinodeInterfaces/VPCIPv6Address';
import {
  DualStackVPCRangesDescription,
  VPCRangesDescription,
} from 'src/features/VPCs/components/VPCRangesDescription';
import { REGION_CAVEAT_HELPER_TEXT } from 'src/features/VPCs/constants';
import { VPCCreateDrawer } from 'src/features/VPCs/VPCCreateDrawer/VPCCreateDrawer';
import { useIsGpuRdmaPlanEnabled } from 'src/hooks/useIsGpuRdmaPlanEnabled';
import { useVPCDualStack } from 'src/hooks/useVPCDualStack';

import { VPCAvailabilityNotice } from './VPCAvailabilityNotice';
import { VPCIPv6Ranges } from './VPCIPv6Ranges';
import { VPCRanges } from './VPCRanges';

import type { LinodeCreateFormValues } from '../utilities';
import type { Theme } from '@linode/ui';

interface Props {
  index: number;
}

export const VPC = ({ index }: Props) => {
  const {
    control,
    getValues,
    resetField,
    setValue,
    formState: { errors },
  } = useFormContext<LinodeCreateFormValues>();
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);

  const [regionId, selectedVPCId] = useWatch({
    control,
    name: ['region', `linodeInterfaces.${index}.vpc.vpc_id`],
  });

  const { data: selectedRegion } = useRegionQuery(regionId);

  const regionSupportsVPCs =
    selectedRegion?.capabilities.includes('VPCs') ?? false;

  const { isGpuRdmaPlanEnabled } = useIsGpuRdmaPlanEnabled();

  const {
    data: vpcs,
    error,
    isLoading,
  } = useAllVPCsQuery({
    enabled: regionSupportsVPCs,
    filter: {
      region: regionId,
      ...(isGpuRdmaPlanEnabled && { vpc_type: 'regular' }),
    },
  });

  const { isDualStackEnabled } = useVPCDualStack();

  const selectedVPC = vpcs?.find((vpc) => vpc.id === selectedVPCId);

  // Check that selected subnet supports IPv6
  const selectedSubnet = selectedVPC?.subnets.find(
    (subnet) =>
      subnet.id === getValues(`linodeInterfaces.${index}.vpc.subnet_id`)
  );

  const showIPv6Fields =
    isDualStackEnabled &&
    Boolean(selectedSubnet?.ipv6?.length && selectedSubnet?.ipv6?.length > 0);

  return (
    <Box sx={{ mb: '16px !important' }}>
      <Stack spacing={1.5}>
        {selectedRegion && !regionSupportsVPCs && <VPCAvailabilityNotice />}
        <Controller
          control={control}
          name={`linodeInterfaces.${index}.vpc.vpc_id`}
          render={({ field, fieldState }) => (
            <Autocomplete
              disabled={!regionSupportsVPCs}
              errorText={error?.[0].reason ?? fieldState.error?.message}
              helperText={
                !regionId ? 'Select a region to see available VPCs.' : undefined
              }
              label="VPC"
              loading={isLoading}
              noMarginTop
              noOptionsText="There are no VPCs in the selected region."
              onBlur={field.onBlur}
              onChange={(e, vpc) => {
                field.onChange(vpc?.id ?? null);

                if (vpc && vpc.subnets.length === 1) {
                  // If the user selects a VPC and the VPC only has one subnet,
                  // preselect that subnet for the user.
                  setValue(
                    `linodeInterfaces.${index}.vpc.subnet_id`,
                    vpc.subnets[0].id,
                    { shouldValidate: true }
                  );
                } else {
                  // Otherwise, just clear the selected subnet
                  resetField(`linodeInterfaces.${index}.vpc.subnet_id`);
                }

                // Clear any previously selected dual-stack values if the current vpc is not dual-stack
                if (isDualStackEnabled && !vpc?.ipv6) {
                  resetField(`linodeInterfaces.${index}.vpc.ipv6`);
                }
              }}
              options={vpcs ?? []}
              placeholder="None"
              textFieldProps={{
                tooltipText: REGION_CAVEAT_HELPER_TEXT,
              }}
              value={selectedVPC ?? null}
            />
          )}
        />
        {regionId && regionSupportsVPCs && (
          <Box>
            <LinkButton onClick={() => setIsCreateDrawerOpen(true)}>
              Create VPC
            </LinkButton>
          </Box>
        )}
        <Controller
          control={control}
          name={`linodeInterfaces.${index}.vpc.subnet_id`}
          render={({ field, fieldState }) => (
            <Autocomplete
              disabled={!regionSupportsVPCs}
              errorText={fieldState.error?.message}
              getOptionLabel={(subnet) => `${subnet.label} (${subnet.ipv4})`}
              label="Subnet"
              noMarginTop
              onBlur={field.onBlur}
              onChange={(e, subnet) => field.onChange(subnet?.id ?? null)}
              options={selectedVPC?.subnets ?? []}
              placeholder="Select Subnet"
              value={
                selectedVPC?.subnets.find(
                  (subnet) => subnet.id === field.value
                ) ?? null
              }
            />
          )}
        />
        <Stack>
          <Controller
            control={control}
            name={`linodeInterfaces.${index}.vpc.ipv4.addresses.0.address`}
            render={({ field, fieldState }) => (
              <VPCIPv4Address
                autoAssignValue="auto"
                disabled={!regionSupportsVPCs}
                errorMessage={
                  fieldState.error?.message ??
                  errors.linodeInterfaces?.[index]?.vpc?.ipv4?.addresses?.[0]
                    ?.message
                }
                fieldValue={field.value}
                onBlur={field.onBlur}
                onChange={field.onChange}
              />
            )}
          />
          {showIPv6Fields && (
            <Box sx={{ mb: 1 }}>
              <Controller
                control={control}
                name={`linodeInterfaces.${index}.vpc.ipv6.slaac.0.range`}
                render={({ field, fieldState }) => (
                  <VPCIPv6Address
                    autoAssignValue="auto"
                    disabled={!regionSupportsVPCs}
                    errorMessage={
                      fieldState.error?.message ??
                      errors.linodeInterfaces?.[index]?.vpc?.ipv6?.slaac?.[0]
                        ?.range?.message
                    }
                    fieldValue={field.value}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                  />
                )}
              />
            </Box>
          )}
          <Box>
            <Divider
              sx={(theme) => ({
                marginBottom: theme.spacingFunction(24),
                maxWidth: '416px',
              })}
            />
            <Typography
              sx={(theme: Theme) => ({
                font: theme.font.bold,
                marginBottom: 1,
              })}
            >
              Public access
            </Typography>
            <Controller
              control={control}
              name={`linodeInterfaces.${index}.vpc.ipv4.addresses.0.nat_1_1_address`}
              render={({ field, fieldState }) => (
                <PublicIPv4Access
                  checked={Boolean(field.value)}
                  disabled={!regionSupportsVPCs}
                  errorMessage={fieldState.error?.message}
                  onChange={field.onChange}
                />
              )}
            />
            {showIPv6Fields && (
              <Controller
                control={control}
                name={`linodeInterfaces.${index}.vpc.ipv6.is_public`}
                render={({ field, fieldState }) => (
                  <PublicIPv6Access
                    checked={field.value === true}
                    disabled={!regionSupportsVPCs}
                    errorMessage={fieldState.error?.message}
                    onChange={field.onChange}
                  />
                )}
              />
            )}
            <Divider
              spacingBottom={8}
              spacingTop={16}
              sx={{ maxWidth: '416px' }}
            />
          </Box>
        </Stack>
        <Box>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1}>
              {!showIPv6Fields && (
                <Stack alignItems="center" direction="row" spacing={1}>
                  <Typography
                    sx={(theme: Theme) => ({ font: theme.font.bold })}
                  >
                    Assign additional IPv4 ranges
                  </Typography>
                  <TooltipIcon
                    status="info"
                    sxTooltipIcon={{ p: 0 }}
                    text={<VPCRangesDescription />}
                  />
                </Stack>
              )}
              {showIPv6Fields && (
                <Stack alignItems="center" direction="row" spacing={1}>
                  <Typography
                    sx={(theme: Theme) => ({ font: theme.font.bold })}
                  >
                    Assign additional IP ranges
                  </Typography>
                  <TooltipIcon
                    status="info"
                    sxTooltipIcon={{ p: 0 }}
                    text={<DualStackVPCRangesDescription />}
                  />
                </Stack>
              )}
            </Stack>
            <VPCRanges disabled={!regionSupportsVPCs} interfaceIndex={index} />
            {showIPv6Fields && (
              <VPCIPv6Ranges
                disabled={!regionSupportsVPCs}
                interfaceIndex={index}
              />
            )}
          </Stack>
          <Divider spacingTop={24} sx={{ maxWidth: '416px' }} />
        </Box>
      </Stack>
      <VPCCreateDrawer
        onClose={() => setIsCreateDrawerOpen(false)}
        onSuccess={(vpc) => {
          setValue(`linodeInterfaces.${index}.vpc.vpc_id`, vpc.id, {
            shouldValidate: true,
          });

          if (vpc.subnets.length === 1) {
            // If the user creates a VPC with just one subnet,
            // preselect it for them
            setValue(
              `linodeInterfaces.${index}.vpc.subnet_id`,
              vpc.subnets[0].id,
              {
                shouldValidate: true,
              }
            );
          }
        }}
        open={isCreateDrawerOpen}
        selectedRegion={regionId}
      />
    </Box>
  );
};
