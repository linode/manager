import { Notice, Stack } from '@linode/ui';
import React from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { useIsReserveIpEnabled } from 'src/features/ReservedIps/utils';
import { useIsGpuRdmaPlanEnabled } from 'src/hooks/useIsGpuRdmaPlanEnabled';

import { useGetLinodeCreateType } from '../Tabs/utils/useGetLinodeCreateType';
import { InterfaceFirewall } from './InterfaceFirewall';
import { InterfaceGeneration } from './InterfaceGeneration';
import { InterfaceType } from './InterfaceType';
import { LinodeIPAddressSelection } from './LinodeIPAddressSelection';
import { RDMAVPC } from './RDMAVPC';
import { isRDMAPlan } from './utilities';
import { VLAN } from './VLAN';
import { VPC } from './VPC';

import type { LinodeCreateFormValues } from '../utilities';

interface Props {
  index: number;
}

export const LinodeInterface = ({ index }: Props) => {
  const {
    control,
    formState: { errors },
    setValue,
  } = useFormContext<LinodeCreateFormValues>();

  const interfaceGeneration = useWatch({
    control,
    name: 'interface_generation',
  });

  const interfaceType = useWatch({
    control,
    name: `linodeInterfaces.${index}.purpose`,
  });

  const selectedPlanId = useWatch({ control, name: 'type' });
  const { isGpuRdmaPlanEnabled } = useIsGpuRdmaPlanEnabled();
  const isRDMA = isGpuRdmaPlanEnabled && isRDMAPlan(selectedPlanId);

  const createType = useGetLinodeCreateType();
  const isCreatingFromBackup = createType === 'Backups';
  const { isReserveIpEnabled } = useIsReserveIpEnabled();

  const disableInterfaceType =
    isCreatingFromBackup && interfaceGeneration !== 'linode';

  // Clear any RDMA VPC selection made while a previously-selected plan was
  // RDMA-capable so it doesn't leak into the submit payload for this plan.
  React.useEffect(() => {
    if (!isRDMA) {
      setValue(`linodeInterfaces.${index}.rdma_vpc`, null);
    }
  }, [isRDMA, index, setValue]);

  return (
    <Stack spacing={2}>
      {errors.linodeInterfaces?.[index]?.message && (
        <Notice
          text={errors.linodeInterfaces?.[index]?.message}
          variant="error"
        />
      )}
      {errors.linodeInterfaces?.[index]?.purpose?.message && (
        <Notice
          text={errors.linodeInterfaces?.[index]?.purpose?.message}
          variant="error"
        />
      )}
      <InterfaceType disabled={disableInterfaceType} index={index} />
      {interfaceType === 'public' &&
        !disableInterfaceType &&
        isReserveIpEnabled && <LinodeIPAddressSelection index={index} />}
      {interfaceType === 'vlan' && !disableInterfaceType && (
        <VLAN index={index} />
      )}
      {interfaceType === 'vpc' && !disableInterfaceType && (
        <VPC index={index} />
      )}
      {isRDMA && interfaceGeneration === 'linode' && <RDMAVPC index={index} />}
      <InterfaceGeneration />
      {interfaceGeneration === 'linode' && interfaceType !== 'vlan' && (
        <InterfaceFirewall index={index} />
      )}
    </Stack>
  );
};
