import { authenticationType } from '@linode/api-v4';
import { Divider, Select, TextField, Typography } from '@linode/ui';
import React from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { HideShowText } from 'src/components/PasswordInput/HideShowText';
import {
  getAuthenticationTypeOption,
  getDestinationFormPendoId,
} from 'src/features/Delivery/deliveryUtils';
import { authenticationTypeOptions } from 'src/features/Delivery/Shared/types';

import type { FormMode, FormType } from 'src/features/Delivery/Shared/types';

interface DestinationTrafficPeakDetailsFormProps {
  controlPaths?: {
    authenticationDetails: string;
    basicAuthenticationPassword: string;
    basicAuthenticationUser: string;
    contentType: string;
    dataCompression: string;
    endpointUrl: string;
  };
  entity: FormType;
  mode: FormMode;
}

const defaultControlPaths = {
  authenticationDetails: 'details.authentication.details',
  basicAuthenticationPassword:
    'details.authentication.details.basic_authentication_password',
  basicAuthenticationUser:
    'details.authentication.details.basic_authentication_user',
  contentType: 'details.content_type',
  dataCompression: 'details.data_compression',
  endpointUrl: 'details.endpoint_url',
} as const;

export const DestinationTrafficPeakDetailsForm = (
  props: DestinationTrafficPeakDetailsFormProps
) => {
  const { controlPaths = defaultControlPaths, mode, entity } = props;

  const { control } = useFormContext();

  const pendoIdPrefix = `${getDestinationFormPendoId(entity, mode)}-`;

  return (
    <>
      <Controller
        control={control}
        name={controlPaths.endpointUrl}
        render={({ field, fieldState }) => (
          <TextField
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Endpoint URL`,
            }}
            label="Endpoint URL"
            labelTooltipText="The HTTPS endpoint for audit log delivery."
            onBlur={field.onBlur}
            onChange={(value) => {
              field.onChange(value);
            }}
            value={field.value}
          />
        )}
      />
      <Divider sx={{ my: 3 }} />
      <Typography sx={{ mt: 0 }} variant="h2">
        Advanced Settings
      </Typography>
      <Select
        disabled
        label="Authentication Type"
        options={authenticationTypeOptions}
        value={getAuthenticationTypeOption(authenticationType.Basic)}
      />
      <Controller
        control={control}
        name={controlPaths.basicAuthenticationUser}
        render={({ field, fieldState }) => (
          <TextField
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Username`,
            }}
            label="Username"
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
        name={controlPaths.basicAuthenticationPassword}
        render={({ field, fieldState }) => (
          <HideShowText
            aria-required
            errorText={fieldState.error?.message}
            inputProps={{
              'data-pendo-id': `${pendoIdPrefix}Password`,
            }}
            label="Password"
            onBlur={field.onBlur}
            onChange={(value) => field.onChange(value)}
            value={field.value}
          />
        )}
      />
    </>
  );
};
