import { yupResolver } from '@hookform/resolvers/yup';
import { isEmpty } from '@linode/api-v4';
import { useCreateVPCMutation, useRegionsQuery } from '@linode/queries';
import { scrollErrorIntoView } from '@linode/utilities';
import { createVPCSchema } from '@linode/validation';
import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';
import { useForm } from 'react-hook-form';

import { useGetLinodeCreateType } from 'src/features/Linodes/LinodeCreate/Tabs/utils/useGetLinodeCreateType';
import { useVPCPermissions } from 'src/features/VPCs/permissions/useVPCPermissions';
import { useIsGpuRdmaPlanEnabled } from 'src/hooks/useIsGpuRdmaPlanEnabled';
import { sendLinodeCreateFormStepEvent } from 'src/utilities/analytics/formEventAnalytics';
import { DEFAULT_SUBNET_IPV4_VALUE } from 'src/utilities/subnets';

import type { CreateVPCPayload, VPC, VPCType } from '@linode/api-v4';

// Custom hook to consolidate shared logic between VPCCreate.tsx and VPCCreateDrawer.tsx
export interface UseCreateVPCInputs {
  handleSelectVPC?: (vpc: VPC) => void;
  onDrawerClose?: () => void;
  pushToVPCPage?: boolean;
  selectedRegion?: string;
}

export const useCreateVPC = (inputs: UseCreateVPCInputs) => {
  const { handleSelectVPC, onDrawerClose, pushToVPCPage, selectedRegion } =
    inputs;

  const navigate = useNavigate();

  const previousSubmitCount = React.useRef<number>(0);

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVPCPermissions('account', ['create_vpc']);
  const userCannotAddVPC = !permissions.create_vpc;

  const createType = useGetLinodeCreateType();
  const isFromLinodeCreate = location.pathname.includes('/linodes/create');

  const { data: regions } = useRegionsQuery();
  const regionsData = regions ?? [];

  const { isPending: isLoadingCreateVPC, mutateAsync: createVPC } =
    useCreateVPCMutation();

  const { isGpuRdmaPlanEnabled } = useIsGpuRdmaPlanEnabled();

  const onCreateVPC = async (values: CreateVPCPayload) => {
    try {
      const payload: CreateVPCPayload = {
        ...values,
        ipv4: values.ipv4
          ?.map((range) => ({ range: range.range?.trim() ?? '' }))
          .filter((range) => range.range !== ''),
      };

      if (!payload.ipv4 || payload.ipv4.length === 0) {
        delete payload.ipv4;
      }

      if (!isGpuRdmaPlanEnabled) {
        delete payload.vpc_type;
      }

      const vpc = await createVPC(payload);
      if (pushToVPCPage) {
        navigate({ to: '/vpcs/$vpcId', params: { vpcId: vpc.id } });
      } else {
        if (handleSelectVPC && onDrawerClose) {
          handleSelectVPC(vpc);
          onDrawerClose();
          form.reset();
        }
      }

      // Fire analytics form submit upon successful VPC creation from Linode Create flow.
      if (isFromLinodeCreate) {
        sendLinodeCreateFormStepEvent({
          createType: createType ?? 'OS',
          headerName: 'Create VPC',
          interaction: 'click',
          label: 'Create VPC',
        });
      }
    } catch (errors) {
      for (const error of errors) {
        if (error?.field === 'subnets.label') {
          form.setError('root.subnetLabel', { message: error.reason });
        } else if (error?.field === 'subnets.ipv4') {
          form.setError('root.subnetIPv4', { message: error.reason });
        } else {
          form.setError(error?.field ?? 'root', { message: error.reason });
        }
      }
    }
  };

  const defaultValues = {
    description: '',
    label: '',
    region: selectedRegion ?? '',
    subnets: [
      {
        ipv4: DEFAULT_SUBNET_IPV4_VALUE,
        label: '',
      },
    ],
    vpc_type: 'regular' as VPCType,
  };

  const form = useForm<CreateVPCPayload>({
    defaultValues,
    mode: 'onBlur',
    resolver: yupResolver(createVPCSchema),
    values: { ...defaultValues },
  });

  const { errors, submitCount } = form.formState;

  React.useEffect(() => {
    if (!isEmpty(errors) && submitCount > previousSubmitCount.current) {
      scrollErrorIntoView(undefined, { behavior: 'smooth' });
    }
    previousSubmitCount.current = submitCount;
  }, [errors, submitCount]);

  return {
    form,
    isLoadingCreateVPC,
    isPermissionsLoading,
    onCreateVPC,
    regionsData,
    userCannotAddVPC,
  };
};
