import { toast } from '@akamai/cds-components/notification-toast';
import { Button } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  useAllLinodesQuery,
  useAllRoutesQuery,
  useCreateRouteMutation,
  useUpdateRouteMutation,
  useVPCIPsQuery,
} from '@linode/queries';
import { getCreateRouteFormSchema } from '@linode/validation';
import * as React from 'react';
import type { Resolver } from 'react-hook-form';
import { FormProvider, useForm } from 'react-hook-form';

import {
  Drawer,
  DrawerInlineActions,
} from 'src/features/VPCs/components/Drawer';

import { NexthopFields } from './NexthopFields';
import { RouteFormFields } from './RouteFormFields';
import {
  getCreateRoutePayload,
  getInterfaceOptions,
  getRouteCount,
  getVPCLocalPrefixes,
} from './utilities';

import type { EditableRoute } from '../utilities';
import type { CreateRouteFormValues } from './types';
import type { Route, VPC } from '@linode/api-v4';

/**
 * Max custom routes that may target a single Linode interface.
 */
const MAX_ROUTES_PER_NEXTHOP = 10;
const NEXTHOP_QUOTA_ERROR = `Next-hop limit reached for this interface (max ${MAX_ROUTES_PER_NEXTHOP} routes per interface).`;

type Props = {
  onClose: () => void;
  open: boolean;
  routes: Route[];
  routeTableId: number;
  vpc: VPC;
} & (
  | { mode: 'edit'; route: EditableRoute }
  | { mode?: 'create'; route?: never }
);

export const RouteDrawer = (props: Props) => {
  const { onClose, open, vpc, routes, routeTableId, route, mode } = props;

  const isEdit = mode === 'edit';
  const title = isEdit ? 'Edit Route' : 'Add route';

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
  } = useCreateRouteMutation(routeTableId);

  const {
    isPending: isUpdatePending,
    mutateAsync: updateRoute,
    reset: resetUpdateRequest,
  } = useUpdateRouteMutation(routeTableId, route?.id ?? -1);

  const mutateFn = isEdit ? updateRoute : createRoute;
  const resetFn = isEdit ? resetUpdateRequest : resetRequest;
  const isMutating = isEdit ? isUpdatePending : isPending;

  const schema = React.useMemo(
    () => getCreateRouteFormSchema({ localPrefixes }),
    [localPrefixes]
  );

  const initialValues = React.useMemo<CreateRouteFormValues>(
    () =>
      isEdit
        ? {
            description: route.description,
            destination: route.destination,
            label: route.label,
            nexthop: route.nexthop,
            nexthop_type: route.nexthop_type,
          }
        : {
            description: '',
            destination: '',
            label: '',
            nexthop: null,
            nexthop_type: null,
          },
    [isEdit, route]
  );

  const form = useForm<CreateRouteFormValues>({
    defaultValues: initialValues,
    mode: 'onBlur',
    resolver: yupResolver(schema) as Resolver<CreateRouteFormValues>,
  });

  const {
    formState: { isDirty, isSubmitting },
    handleSubmit,
    reset: resetForm,
    watch,
  } = form;

  const [nexthopType, nexthop] = watch(['nexthop_type', 'nexthop']);
  // Keeping the route's current Nexthop doesn't add a route to that interface,
  // so it shouldn't count against the quota. Compare against initialValues
  // (the form's starting state) rather than `route`, so the check follows the
  // form's own values and stays correct in create mode.
  const isNexthopUnchanged =
    nexthopType === initialValues.nexthop_type &&
    nexthop === initialValues.nexthop;
  // TODO: UIE-13588 - Include VPN Gateways in quota validation.
  const shouldValidateQuota =
    open && nexthopType === 'interface_id' && !isNexthopUnchanged;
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
    shouldValidateQuota &&
    nexthop !== null &&
    getRouteCount(quotaRoutes ?? [], nexthopType, nexthop) >=
      MAX_ROUTES_PER_NEXTHOP;

  const handleClose = () => {
    if (!open) {
      return;
    }
    resetForm(initialValues);
    resetFn();
    onClose();
  };

  const onSubmit = async (values: CreateRouteFormValues) => {
    const { nexthop_type, ...rest } = values;
    if (
      !nexthop_type ||
      isNexthopAtQuota ||
      isQuotaUnavailable ||
      isNexthopLoading ||
      isMutating
    ) {
      return;
    }
    try {
      const payload = getCreateRoutePayload({ ...rest, nexthop_type });
      // The update API only changes fields that are sent,
      // so an empty description must be sent to clear it.
      await mutateFn(
        isEdit ? { ...payload, description: rest.description } : payload
      );
      toast.open({
        text: isEdit
          ? 'Route updated successfully.'
          : 'Route added successfully.',
        type: 'success',
      });
      handleClose();
    } catch {
      // map API errors to fields / show a general error here
    }
  };

  return (
    <Drawer
      aria-label={title}
      data-testid={`${isEdit ? 'edit' : 'create'}-route-drawer`}
      onClose={handleClose}
      open={open}
    >
      <div slot="header">{title}</div>
      <FormProvider {...form}>
        <form noValidate onSubmit={handleSubmit(onSubmit)} slot="body">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: Spacing.S16,
            }}
          >
            <RouteFormFields />
            <NexthopFields
              isEdit={isEdit}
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
                processing={isMutating || isSubmitting}
                type="submit"
                variant="primary"
              >
                {isEdit ? 'Save' : 'Add route'}
              </Button>
            </DrawerInlineActions>
          </div>
        </form>
      </FormProvider>
    </Drawer>
  );
};
