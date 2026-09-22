import { firewallQueries, useQueryClient } from '@linode/queries';
import {
  Box,
  FormControl,
  Radio,
  RadioGroup,
  TooltipIcon,
  Typography,
} from '@linode/ui';
import { FormControlLabel, Stack } from '@mui/material';
import { useSnackbar } from 'notistack';
import type { ChangeEvent } from 'react';
import React from 'react';
import { useController, useFormContext, useWatch } from 'react-hook-form';

import { FormLabel } from 'src/components/FormLabel';
import { useIsGpuRdmaPlanEnabled } from 'src/hooks/useIsGpuRdmaPlanEnabled';

import { getDefaultFirewallForInterfacePurpose, isRDMAPlan } from './utilities';

import type { LinodeCreateFormValues } from '../utilities';
import type { InterfacePurpose } from '@linode/api-v4';

interface Props {
  disabled: boolean;
  index: number;
}

const interfaceTypes = [
  {
    label: 'Public Internet',
    purpose: 'public',
    description:
      'Connects your Linode to the internet and allows traffic through its public IP address.',
  },
  {
    label: 'VPC',
    purpose: 'vpc',
    description:
      'Connects your Linode to a private, Layer 3 isolated network, allowing secure communication with other Linodes in the same VPC.',
  },
  {
    label: 'VLAN',
    purpose: 'vlan',
    description:
      'Connects your Linode to a private Layer 2 network, enabling local communication with other Linodes.',
  },
] as const;

export const InterfaceType = ({ disabled, index }: Props) => {
  const queryClient = useQueryClient();

  const { enqueueSnackbar } = useSnackbar();

  const { control, getFieldState, getValues, setValue, resetField } =
    useFormContext<LinodeCreateFormValues>();
  // Store the firewall selection for each purpose, including null for "no firewall".
  const firewallsByPurpose = React.useRef<
    Partial<Record<InterfacePurpose, null | number>>
  >({});

  const selectedPlanId = useWatch({ control, name: 'type' });
  const { isGpuRdmaPlanEnabled } = useIsGpuRdmaPlanEnabled();
  const isRDMA = isGpuRdmaPlanEnabled && isRDMAPlan(selectedPlanId);

  const { field } = useController({
    control,
    name: `linodeInterfaces.${index}.purpose`,
  });

  const onChange = async (value: InterfacePurpose) => {
    const firewallFieldName = `linodeInterfaces.${index}.firewall_id` as const;
    const previousPurpose = field.value;
    const currentFirewallId = getValues(firewallFieldName);

    // Save the firewall selection for the previous purpose (including null for no firewall selected)
    // Firewall will be saved individually for each purpose, so switching back and forth between purposes
    // will restore the last selected firewall for that purpose.
    if (previousPurpose && previousPurpose !== 'vlan') {
      firewallsByPurpose.current[previousPurpose] =
        typeof currentFirewallId === 'number' ? currentFirewallId : null;
    }

    // Change the interface purpose (Public, VPC, VLAN)
    field.onChange(value);

    // VLAN interfaces do not support Firewalls, so set
    // the Firewall ID to `-1` to be safe and early return.
    if (value === 'vlan') {
      setValue(firewallFieldName, -1);
      return;
    }

    // Restore a previously selected firewall for this purpose, if available.
    if (
      Object.prototype.hasOwnProperty.call(firewallsByPurpose.current, value)
    ) {
      const saved = firewallsByPurpose.current[value];
      if (typeof saved === 'number') {
        setValue(firewallFieldName, saved);
      } else {
        resetField(firewallFieldName);
      }
      return;
    }
    // No saved value exists for this purpose yet. Reset so values from another
    // purpose are not carried over.
    resetField(firewallFieldName);

    // If the user has not touched the Firewall field...
    if (!getFieldState(firewallFieldName).isTouched) {
      try {
        const firewallSettings = await queryClient.ensureQueryData(
          firewallQueries.settings
        );

        const defaultFirewall = getDefaultFirewallForInterfacePurpose(
          value,
          firewallSettings
        );

        // If this Interface type has a default firewall, set it
        if (defaultFirewall) {
          setValue(firewallFieldName, defaultFirewall);
        }
      } catch {
        // The fetch to get Firewall Settings will fail for restricted users.
        enqueueSnackbar('Unable to retrieve default Firewall.', {
          variant: 'warning',
        });
      }
    }
  };

  const networkConnectionTooltipText = disabled ? (
    'You cannot use Configuration Profile Interfaces when deploying to a new Linode from a backup.'
  ) : (
    <Stack spacing={1.5}>
      <Typography>
        Network connection for management and general application traffic.
      </Typography>
      <Typography>
        A public interface is assigned by default to ensure the Linode can boot,
        but you can choose a VPC or VLAN instead. Additional interfaces can be
        added later.
      </Typography>
    </Stack>
  );

  return (
    <FormControl>
      <Box alignItems="center" display="flex" flexDirection="row" mt={1}>
        <FormLabel id="network-connection-label" sx={{ fontSize: '16px' }}>
          Network Connection{isRDMA ? ' (Regular)' : ''}
        </FormLabel>
        <TooltipIcon
          status="info"
          sxTooltipIcon={{
            padding: 0,
            marginLeft: '8px',
            marginBottom: '8px',
          }}
          text={networkConnectionTooltipText}
        />
      </Box>
      <RadioGroup
        aria-describedby="network-connection-helper-text"
        aria-labelledby="network-connection-label"
        onChange={(_: ChangeEvent, value: InterfacePurpose) => onChange(value)}
        value={field.value}
      >
        {interfaceTypes.map((interfaceType) => (
          <FormControlLabel
            control={<Radio />}
            data-qa-interface-type-option={interfaceType.purpose}
            disabled={disabled}
            key={interfaceType.purpose}
            label={
              <Stack direction="row" mt={1.25} spacing={0.5}>
                <Typography>{interfaceType.label}</Typography>
                <TooltipIcon
                  status="info"
                  sxTooltipIcon={{ p: 0, ml: 0.5 }}
                  text={interfaceType.description}
                  tooltipPosition="right"
                />
              </Stack>
            }
            sx={{ alignItems: 'flex-start' }}
            value={disabled ? false : interfaceType.purpose}
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
};
