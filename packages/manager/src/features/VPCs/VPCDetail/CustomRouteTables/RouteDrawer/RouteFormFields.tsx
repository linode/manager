import { TextArea, TextField } from '@akamai/cds-components/react';
import * as React from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { RouteFormField } from './RouteFormField';

import type { CreateRouteFormValues } from './types';

type Props = {
  destinationError?: string;
};

/**
 * Label, description, and destination fields of the route form.
 */
export const RouteFormFields = ({ destinationError }: Props) => {
  const { control } = useFormContext<CreateRouteFormValues>();

  return (
    <>
      <Controller
        control={control}
        name="label"
        render={({ field, fieldState }) => (
          <RouteFormField
            annotation="1–64 characters. Letters, numbers, and hyphens only. No consecutive dashes."
            error={fieldState.error?.message}
            id="route-label"
            label="Label"
          >
            <TextField
              data-qa-route-label
              error={Boolean(fieldState.error)}
              id="route-label"
              onBlurred={() => field.onBlur()}
              onChange={(e) => field.onChange(String(e.detail ?? ''))}
              placeholder="e.g. rt-web-01"
              value={field.value}
            />
          </RouteFormField>
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <RouteFormField
            annotation="Optional"
            error={fieldState.error?.message}
            id="route-description"
            label="Description"
          >
            <TextArea
              data-qa-route-description
              error={Boolean(fieldState.error)}
              id="route-description"
              onBlurred={() => field.onBlur()}
              onChange={(e) => field.onChange(String(e.detail ?? ''))}
              rows={3}
              value={field.value}
            />
          </RouteFormField>
        )}
      />
      <Controller
        control={control}
        name="destination"
        render={({ field, fieldState }) => {
          const error = fieldState.error?.message ?? destinationError;

          return (
            <RouteFormField
              annotation="Enter an IPv4 or IPv6 CIDR block"
              error={error}
              id="route-destination"
              label="Destination CIDR"
            >
              <TextField
                data-qa-route-destination
                error={Boolean(error)}
                id="route-destination"
                onBlurred={() => field.onBlur()}
                onChange={(e) => field.onChange(String(e.detail ?? ''))}
                placeholder="e.g. 10.2.0.0/24 or 2001:db8::/32"
                value={field.value}
              />
            </RouteFormField>
          );
        }}
      />
    </>
  );
};
