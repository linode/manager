import { useAllVPCsQuery, useRegionQuery, useTypeQuery } from '@linode/queries';
import {
  Autocomplete,
  Box,
  Checkbox,
  Divider,
  FormControlLabel,
  LinkButton,
  Notice,
  Select,
  Stack,
  TooltipIcon,
  Typography,
} from '@linode/ui';
import Grid from '@mui/material/Grid';
import ipaddr from 'ipaddr.js';
import React, { useState } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { FormLabel } from 'src/components/FormLabel';
import { REGION_CAVEAT_HELPER_TEXT } from 'src/features/VPCs/constants';
import { VPCCreateDrawer } from 'src/features/VPCs/VPCCreateDrawer/VPCCreateDrawer';

import { VPCAvailabilityNotice } from './VPCAvailabilityNotice';

import type { LinodeCreateFormValues } from '../utilities';

interface Props {
  index: number;
}

/**
 * RDMA plans require a separate VPC/subnet selection for their RDMA network
 * connection, in addition to the primary interface configured above.
 */
export const RDMAVPC = ({ index }: Props) => {
  const labelTooltipText = (
    <Stack spacing={1.5}>
      <Typography>
        Provides direct memory access over high-speed networks optimized for
        GPU-to-GPU communication in high-performance clusters.
      </Typography>
      <Typography>
        <ul>
          <li key="1">Requires an RDMA VPC type</li>
          <li key="2">
            Interface quantity is fixed by plan and can&apos;t be added or
            post-creation
          </li>
          <li key="3">
            Doesn&apos;t support firewalls, IPv6, or public access
          </li>
        </ul>
      </Typography>
    </Stack>
  );

  const { control, resetField, setValue, setError, clearErrors } =
    useFormContext<LinodeCreateFormValues>();
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);

  const [regionId, selectedVPCId, selectedTypeId, autoAssignIpv4] = useWatch({
    control,
    name: [
      'region',
      `linodeInterfaces.${index}.rdma_vpc.vpc_id`,
      'type',
      `linodeInterfaces.${index}.rdma_vpc.auto_assign_ipv4`,
    ],
  });

  const { data: selectedType } = useTypeQuery(
    selectedTypeId,
    Boolean(selectedTypeId)
  );

  const gpuCount = selectedType?.gpus ?? 0;

  // Mirror the plan's required RDMA interface count into form state so the
  // submit-time payload builder can read it without an extra plan lookup.
  React.useEffect(() => {
    setValue(`linodeInterfaces.${index}.rdma_vpc.gpu_count`, gpuCount);
  }, [gpuCount, index, setValue]);

  const { data: selectedRegion } = useRegionQuery(regionId);

  const regionSupportsVPCs =
    selectedRegion?.capabilities.includes('VPCs') ?? false;

  const {
    data: vpcs,
    error,
    isLoading,
  } = useAllVPCsQuery({
    enabled: regionSupportsVPCs,
    filter: { region: regionId, vpc_type: 'rdma' },
  });

  const selectedVPC = vpcs?.find((vpc) => vpc.id === selectedVPCId);

  return (
    <Box>
      <Stack spacing={1.5}>
        <Box alignItems="center" display="flex" flexDirection="row" mt={1}>
          <FormLabel id="network-connection-label" sx={{ fontSize: '16px' }}>
            Network Connection (RDMA - VPC)
          </FormLabel>
          <TooltipIcon
            status="info"
            sxTooltipIcon={{
              padding: 0,
              marginLeft: '8px',
              marginBottom: '8px',
            }}
            text={labelTooltipText}
            width={300}
          />
        </Box>
        {gpuCount > 0 && (
          <Notice variant="info">
            This plan provisions {gpuCount} RDMA interfaces. Assign them to an
            RDMA VPC and subnet.
          </Notice>
        )}
        {selectedRegion && !regionSupportsVPCs && <VPCAvailabilityNotice />}
        <Controller
          control={control}
          name={`linodeInterfaces.${index}.rdma_vpc.vpc_id`}
          render={({ field, fieldState }) => (
            <Autocomplete
              disabled={!regionSupportsVPCs}
              errorText={error?.[0].reason ?? fieldState.error?.message}
              helperText={
                !regionId ? 'Select a region to see available VPCs.' : undefined
              }
              label="RDMA VPC"
              loading={isLoading}
              noOptionsText="There are no VPCs in the selected region."
              onBlur={field.onBlur}
              onChange={(e, vpc) => {
                field.onChange(vpc?.id ?? null);

                if (vpc && vpc.subnets.length === 1) {
                  // If the user selects a VPC and the VPC only has one subnet,
                  // preselect that subnet for the user.
                  setValue(
                    `linodeInterfaces.${index}.rdma_vpc.subnet_id`,
                    vpc.subnets[0].id,
                    { shouldValidate: true }
                  );
                } else {
                  // Otherwise, just clear the selected subnet
                  resetField(`linodeInterfaces.${index}.rdma_vpc.subnet_id`);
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
          name={`linodeInterfaces.${index}.rdma_vpc.subnet_id`}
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
        <Controller
          control={control}
          name={`linodeInterfaces.${index}.rdma_vpc.auto_assign_ipv4`}
          render={({ field }) => (
            <FormControlLabel
              checked={field.value ?? true}
              control={<Checkbox />}
              disabled={!regionSupportsVPCs}
              label="Auto-assign VPC IPv4"
              onChange={(e, checked) => field.onChange(checked)}
            />
          )}
        />
        {autoAssignIpv4 === false && gpuCount > 0 && (
          <Grid columnSpacing={2} container rowSpacing={1.5}>
            {Array.from({ length: gpuCount }, (_, i) => (
              <Grid key={i} size={{ sm: 6, xs: 12 }}>
                <Controller
                  control={control}
                  name={`linodeInterfaces.${index}.rdma_vpc.ipv4_addresses.${i}`}
                  render={({ field, fieldState }) => (
                    <Select
                      clearable
                      creatable
                      errorText={fieldState.error?.message}
                      label={`RDMA interface ${i + 1} VPC IPv4`}
                      onChange={(e, value) => {
                        const fieldName =
                          `linodeInterfaces.${index}.rdma_vpc.ipv4_addresses.${i}` as const;

                        if (!value) {
                          // Cleared via the "x" button - leave the field blank
                          // (instead of snapping back to "Auto-assign") so the
                          // user can enter a new value.
                          field.onChange('');
                          clearErrors(fieldName);
                          return;
                        }

                        if (value.value === 'auto') {
                          field.onChange(null);
                          clearErrors(fieldName);
                          return;
                        }

                        field.onChange(value.label);

                        if (!ipaddr.IPv4.isValid(value.label)) {
                          setError(fieldName, {
                            message:
                              'Must be a valid IPv4 address, e.g. 192.168.2.0',
                            type: 'validate',
                          });
                        } else {
                          clearErrors(fieldName);
                        }
                      }}
                      options={[{ label: 'Auto-assign', value: 'auto' }]}
                      placeholder="Select Auto-assign or enter a custom IPv4 address"
                      required
                      value={
                        field.value
                          ? { label: field.value, value: field.value }
                          : field.value === ''
                            ? null
                            : { label: 'Auto-assign', value: 'auto' }
                      }
                    />
                  )}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Stack>
      <VPCCreateDrawer
        onClose={() => setIsCreateDrawerOpen(false)}
        onSuccess={(vpc) => {
          setValue(`linodeInterfaces.${index}.rdma_vpc.vpc_id`, vpc.id, {
            shouldValidate: true,
          });

          if (vpc.subnets.length === 1) {
            // If the user creates a VPC with just one subnet,
            // preselect it for them
            setValue(
              `linodeInterfaces.${index}.rdma_vpc.subnet_id`,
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
      <Divider spacingTop={24} sx={{ maxWidth: '416px' }} />
    </Box>
  );
};
