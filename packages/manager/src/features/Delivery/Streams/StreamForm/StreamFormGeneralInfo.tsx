import { streamType } from '@linode/api-v4';
import { Autocomplete, Paper, TextField, Typography } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import React from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import {
  getPendoPageId,
  getStreamTypeOption,
  isFormInEditMode,
  mapAutocompleteOptionsWithPendo,
  renderOptionsWithPendo,
  useACLPLogsFlags,
  useIsLkeEAuditLogsTypeSelectionEnabled,
} from 'src/features/Delivery/deliveryUtils';
import { streamTypeOptions } from 'src/features/Delivery/Shared/types';
import { DEFAULT_AUDIT_LOG_EVENT_CATEGORIES } from 'src/features/Delivery/Streams/constants';

import { EventCategories } from './EventCategories';

import type { StreamAndDestinationFormType } from './types';
import type {
  AutocompleteOption,
  FormMode,
} from 'src/features/Delivery/Shared/types';

interface StreamFormGeneralInfoProps {
  mode: FormMode;
  streamId?: string;
}

export const StreamFormGeneralInfo = (props: StreamFormGeneralInfoProps) => {
  const { mode } = props;

  const theme = useTheme();
  const { control, setValue } = useFormContext<StreamAndDestinationFormType>();
  const isLkeEAuditLogsTypeSelectionDisabled =
    !useIsLkeEAuditLogsTypeSelectionEnabled();
  const { auditLogEventCategoriesEnabled, isVPNGatewayEnabled } =
    useACLPLogsFlags();

  const pendoIdPrefix = `${getPendoPageId('stream', mode)}-`;
  const description = {
    audit_logs:
      'Audit logs record state-changing operations on cloud resources and authentication events, and are delivered in CloudEvents JSON format.',
    lke_audit_logs:
      'Kubernetes API server audit logs capture state-changing operations on LKE-E cluster resources, and are delivered in native Kubernetes audit format.',
    vpngw_ipsec_logs:
      'VPN Gateway IPSec logs capture state-changing operations on VPN Gateway resources, and are delivered in native IPSec log format.',
    vpngw_bgp_logs:
      'VPN Gateway BGP logs capture state-changing operations on VPN Gateway resources, and are delivered in native BGP log format.',
  };
  const pendoIds = {
    audit_logs: `${pendoIdPrefix}Audit Logs`,
    lke_audit_logs: `${pendoIdPrefix}Kubernetes Audit Logs`,
    vpngw_ipsec_logs: `${pendoIdPrefix}VPN Gateway IPSec Logs`,
    vpngw_bgp_logs: `${pendoIdPrefix}VPN Gateway BGP Logs`,
  };

  const filteredStreamTypeOptions = streamTypeOptions.filter((item) => {
    if (item.value === streamType.LKEAuditLogs) {
      return !isLkeEAuditLogsTypeSelectionDisabled;
    }

    if (
      item.value === streamType.VPNGW_IPSec ||
      item.value === streamType.VPNGW_BGP
    ) {
      return isVPNGatewayEnabled;
    }

    return true;
  });

  const streamTypeOptionsWithPendo: AutocompleteOption[] =
    mapAutocompleteOptionsWithPendo(filteredStreamTypeOptions, pendoIds);

  const selectedStreamType = useWatch({
    control,
    name: 'stream.type',
  });

  const updateStreamDetails = (value: string) => {
    let details = null;
    if (value === streamType.AuditLogs && auditLogEventCategoriesEnabled) {
      details = { sub_types: [...DEFAULT_AUDIT_LOG_EVENT_CATEGORIES] };
    } else if (value === streamType.LKEAuditLogs) {
      details = {
        cluster_ids: [],
        is_auto_add_all_clusters_enabled: false,
      };
    } else if (
      value === streamType.VPNGW_IPSec ||
      value === streamType.VPNGW_BGP
    ) {
      details = {
        vpn_gateway_ids: [],
      };
    }

    setValue('stream.details', details);
  };

  return (
    <Paper>
      <Typography variant="h2">General Information</Typography>
      <Controller
        control={control}
        name="stream.label"
        render={({ field, fieldState }) => (
          <TextField
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Name`,
            }}
            label="Stream Name"
            onBlur={field.onBlur}
            onChange={(value) => {
              field.onChange(value);
            }}
            value={field.value}
          />
        )}
      />
      <Controller
        control={control}
        name="stream.type"
        render={({ field, fieldState }) => (
          <Autocomplete
            disableClearable
            disabled={
              isFormInEditMode(mode) || filteredStreamTypeOptions.length <= 1
            }
            errorText={fieldState.error?.message}
            label="Stream Type"
            onBlur={field.onBlur}
            onChange={(_, { value }: AutocompleteOption) => {
              field.onChange(value);
              updateStreamDetails(value);
            }}
            options={streamTypeOptionsWithPendo}
            renderOption={renderOptionsWithPendo}
            textFieldProps={{
              inputProps: {
                'data-pendo-id': `${pendoIdPrefix}Stream Type`,
              },
            }}
            value={getStreamTypeOption(field.value)}
          />
        )}
      />
      <Typography
        sx={{
          mt: theme.spacingFunction(16),
          maxWidth: 440,
          whiteSpace: 'preserve-spaces',
        }}
      >
        {description[selectedStreamType]}
      </Typography>
      {auditLogEventCategoriesEnabled &&
        selectedStreamType === streamType.AuditLogs && <EventCategories />}
    </Paper>
  );
};
