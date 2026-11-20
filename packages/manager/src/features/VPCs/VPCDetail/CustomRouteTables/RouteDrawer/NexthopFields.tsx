import { Select } from '@akamai/cds-components/react';
import * as React from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';

import { getFormattedNextHopType } from '../utilities';
import { RouteFormField } from './RouteFormField';
import {
  EDIT_NEXTHOP_TYPE_OPTIONS,
  isTargetedType,
  NEXTHOP_TYPE_OPTIONS,
} from './utilities';

import type { CreateRouteFormValues } from './types';
import type { CreatableNexthopType } from '@linode/api-v4';

export interface NexthopTypeOption {
  label: string;
  value: CreatableNexthopType;
}

export interface NexthopOption {
  label: string;
  value: number;
}

interface Props {
  isEdit: boolean;
  isNexthopLoading: boolean;
  /**
   * An error for the selected Nexthop that doesn't come from the form schema,
   * e.g. the interface route quota.
   */
  nexthopError?: string;
  nexthopOptions: NexthopOption[];
  nexthopTypeError?: string;
}

/**
 * Nexthop Type and Nexthop selects. Choosing a type enables the Nexthop select
 * for types that need a target and resets any previous Nexthop.
 */
export const NexthopFields = (props: Props) => {
  const {
    isEdit,
    nexthopOptions,
    isNexthopLoading,
    nexthopError,
    nexthopTypeError,
  } = props;
  const nexthopTypeOptions = isEdit
    ? EDIT_NEXTHOP_TYPE_OPTIONS
    : NEXTHOP_TYPE_OPTIONS;

  const { clearErrors, control, setValue } =
    useFormContext<CreateRouteFormValues>();

  const nexthopType = useWatch({ control, name: 'nexthop_type' });

  const noNexthopOptionsMessage =
    nexthopType === 'vpn_gateway_id'
      ? 'No VPN Gateways available.'
      : 'No active Linode interfaces in this VPC.';

  const onlyLinodeInterfacesMessage =
    nexthopType === 'interface_id'
      ? 'Only Linodes with Linode interfaces are supported.'
      : undefined;
  // The select is disabled without options, so explain why instead of showing a "required" error.
  const hasNoNexthopOptions =
    isTargetedType(nexthopType) &&
    !isNexthopLoading &&
    nexthopOptions.length === 0;

  return (
    <>
      <Controller
        control={control}
        name="nexthop_type"
        render={({ field, fieldState }) => {
          const error =
            fieldState.error?.type === 'server'
              ? fieldState.error.message
              : (nexthopTypeError ?? fieldState.error?.message);
          return (
            <RouteFormField
              annotation="Choose how traffic is forwarded to the destination."
              error={error}
              id="route-nexthop-type"
              label="Nexthop Type"
            >
              <Select
                clearable
                data-qa-route-nexthop-type
                error={Boolean(error)}
                id="route-nexthop-type"
                items={nexthopTypeOptions}
                onBlur={() => field.onBlur()}
                onChange={(e) => {
                  field.onChange(e.detail?.value ?? null);
                  setValue('nexthop', null, { shouldDirty: true });
                  clearErrors(['nexthop', 'nexthop_type']);
                }}
                placeholder="Select a Nexthop Type"
                selected={
                  nexthopTypeOptions.find(
                    (option) => option.value === field.value
                  ) ?? null
                }
                valueFn={(option) => option.label}
              />
            </RouteFormField>
          );
        }}
      />
      <Controller
        control={control}
        name="nexthop"
        render={({ field, fieldState }) => {
          const error =
            fieldState.error?.type === 'server'
              ? fieldState.error.message
              : isTargetedType(nexthopType) && !hasNoNexthopOptions
                ? (nexthopError ?? fieldState.error?.message)
                : undefined;
          return (
            <RouteFormField
              annotation={
                hasNoNexthopOptions
                  ? noNexthopOptionsMessage
                  : onlyLinodeInterfacesMessage
              }
              error={error}
              id="route-nexthop"
              label="Nexthop"
            >
              <Select
                data-qa-route-nexthop
                disabled={
                  !isTargetedType(nexthopType) ||
                  isNexthopLoading ||
                  nexthopOptions.length === 0
                }
                error={Boolean(error)}
                id="route-nexthop"
                isLoading={isNexthopLoading}
                items={nexthopOptions}
                noItemsLabel={noNexthopOptionsMessage}
                onBlur={() => field.onBlur()}
                onChange={(e) => {
                  field.onChange(e.detail?.value ?? null);
                  clearErrors('nexthop');
                }}
                placeholder={
                  nexthopType && !isTargetedType(nexthopType)
                    ? `Not applicable for ${getFormattedNextHopType(nexthopType)} routes`
                    : 'Select a Nexthop'
                }
                selected={
                  nexthopOptions.find(
                    (option) => option.value === field.value
                  ) ?? null
                }
                valueFn={(option) => option.label}
              />
            </RouteFormField>
          );
        }}
      />
    </>
  );
};
