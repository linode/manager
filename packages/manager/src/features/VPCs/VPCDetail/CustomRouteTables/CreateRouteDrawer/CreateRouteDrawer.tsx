import { toast } from '@akamai/cds-components/notification-toast';
import { Button, TextArea, TextField } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  useAllLinodesQuery,
  useAllRoutesQuery,
  useCreateRouteMutation,
  useVPCIPsQuery,
} from '@linode/queries';
import { getCreateRouteFormSchema } from '@linode/validation';
import * as React from 'react';
import type { Resolver } from 'react-hook-form';
import { Controller, FormProvider, useForm } from 'react-hook-form';

import {
  Drawer,
  DrawerInlineActions,
} from 'src/features/VPCs/components/Drawer';

import { NexthopFields } from './NexthopFields';
import { RouteFormField } from './RouteFormField';
import {
  getCreateRoutePayload,
  getInterfaceOptions,
  getRouteCount,
  getVPCLocalPrefixes,
} from './utilities';

import type { CreatableNexthopType, Route, VPC } from '@linode/api-v4';

/**
 * Max custom routes that may target a single Linode interface.
 */
const MAX_ROUTES_PER_NEXTHOP = 10;
const NEXTHOP_QUOTA_ERROR = `Next-hop limit reached for this interface (max ${MAX_ROUTES_PER_NEXTHOP} routes per interface).`;

export interface CreateRouteFormValues {
  description: string;
  destination: string;
  label: string;
  nexthop: null | number;
  nexthop_type: CreatableNexthopType | null;
}

interface Props {
  onClose: () => void;
  open: boolean;
  routes: Route[];
  routeTableId: number;
  vpc: VPC;
}

const initialValues: CreateRouteFormValues = {
  description: '',
  destination: '',
  label: '',
  nexthop: null,
  nexthop_type: null,
};

export const CreateRouteDrawer = (props: Props) => {
  const { onClose, open, vpc, routes, routeTableId } = props;

  const { data: vpcIPs, isLoading: isInterfacesLoading } = useVPCIPsQuery(
    vpc.id,
    {},
    open
  );

  const linodeIds = React.useMemo(
    () => [
      ...new Set<number>(
        (vpcIPs ?? [])
          .filter((ip) => ip.active)
          .map((ip) => ip.linode_id)
          .filter((id): id is number => id !== null)
      ),
    ],
    [vpcIPs]
  );

  const { data: linodes, isLoading: isLinodesLoading } = useAllLinodesQuery(
    {},
    { '+or': linodeIds.map((id) => ({ id })) },
    open && linodeIds.length > 0
  );

  const localPrefixes = React.useMemo(
    () => getVPCLocalPrefixes(routes, vpc),
    [routes, vpc]
  );

  const interfaceOptions = React.useMemo(
    () => getInterfaceOptions(vpcIPs ?? [], linodes),
    [vpcIPs, linodes]
  );

  const {
    isPending,
    mutateAsync: createRoute,
    reset: resetRequest,
  } = useCreateRouteMutation(routeTableId ?? -1);

  const schema = React.useMemo(
    () => getCreateRouteFormSchema({ localPrefixes }),
    [localPrefixes]
  );

  const form = useForm<CreateRouteFormValues>({
    defaultValues: initialValues,
    mode: 'onBlur',
    resolver: yupResolver(schema) as Resolver<CreateRouteFormValues>,
  });

  const {
    control,
    formState: { isDirty, isSubmitting },
    handleSubmit,
    reset: resetForm,
    watch,
  } = form;

  const [nexthopType, nexthop] = watch(['nexthop_type', 'nexthop']);
  // TODO: UIE-13588 - Include VPN Gateways in quota validation.
  const shouldValidateQuota = open && nexthopType === 'interface_id';
  // TODO: UIE-13606 - Use the API results count once filtering by Nexthop ID is supported.
  const {
    data: quotaRoutes,
    isPending: isQuotaPending,
    isError: isQuotaError,
  } = useAllRoutesQuery(
    routeTableId,
    { nexthop_type: 'interface_id' },
    shouldValidateQuota
  );
  const isQuotaUnavailable =
    shouldValidateQuota && (isQuotaPending || isQuotaError);

  // TODO: UIE-13588 - Add VPN Gateway options when the service becomes available.
  const nexthopOptions = nexthopType === 'interface_id' ? interfaceOptions : [];

  // TODO: UIE-13588 - Handle VPN Gateway loading states.
  const isNexthopLoading =
    nexthopType === 'interface_id' && (isInterfacesLoading || isLinodesLoading);

  // TODO: UIE-13588 - Extend quota validation to VPN Gateways when supported in the UI.
  const isNexthopAtQuota =
    nexthopType === 'interface_id' &&
    nexthop !== null &&
    getRouteCount(quotaRoutes ?? [], nexthopType, nexthop) >=
      MAX_ROUTES_PER_NEXTHOP;

  const handleClose = () => {
    if (!open) {
      return;
    }
    resetForm(initialValues);
    resetRequest();
    onClose();
  };

  const onSubmit = async (values: CreateRouteFormValues) => {
    const { nexthop_type, ...rest } = values;
    if (
      !nexthop_type ||
      isNexthopAtQuota ||
      isQuotaUnavailable ||
      isNexthopLoading ||
      isPending
    ) {
      return;
    }
    try {
      await createRoute(getCreateRoutePayload({ ...rest, nexthop_type }));
      toast.open({
        text: 'Route added successfully.',
        type: 'success',
      });
      handleClose();
    } catch {
      // map API errors to fields / show a general error here
    }
  };

  return (
    <Drawer
      aria-label="Add route"
      data-testid="create-route-drawer"
      onClose={handleClose}
      open={open}
    >
      <div slot="header">Add route</div>
      <FormProvider {...form}>
        <form noValidate onSubmit={handleSubmit(onSubmit)} slot="body">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: Spacing.S16,
            }}
          >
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
              render={({ field, fieldState }) => (
                <RouteFormField
                  annotation="Enter an IPv4 or IPv6 CIDR block"
                  error={fieldState.error?.message}
                  id="route-destination"
                  label="Destination CIDR"
                >
                  <TextField
                    data-qa-route-destination
                    error={Boolean(fieldState.error)}
                    id="route-destination"
                    onBlurred={() => field.onBlur()}
                    onChange={(e) => field.onChange(String(e.detail ?? ''))}
                    placeholder="e.g. 10.2.0.0/24 or 2001:db8::/32"
                    value={field.value}
                  />
                </RouteFormField>
              )}
            />
            <NexthopFields
              isNexthopLoading={isNexthopLoading}
              nexthopError={isNexthopAtQuota ? NEXTHOP_QUOTA_ERROR : undefined}
              nexthopOptions={nexthopOptions}
            />
            <DrawerInlineActions>
              <Button
                data-testid="create-route-cancel-button"
                onClick={handleClose}
                variant="secondary"
              >
                Cancel
              </Button>
              <Button
                data-testid="create-route-drawer-button"
                disabled={!isDirty || isNexthopAtQuota || isQuotaUnavailable}
                processing={isPending || isSubmitting}
                type="submit"
                variant="primary"
              >
                Add route
              </Button>
            </DrawerInlineActions>
          </div>
        </form>
      </FormProvider>
    </Drawer>
  );
};
