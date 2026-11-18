import { toast } from '@akamai/cds-components/notification-toast';
import { Button, NotificationBanner } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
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

import { Box } from 'src/features/VPCs/components/Box/Box';
import {
  Drawer,
  DrawerInlineActions,
} from 'src/features/VPCs/components/Drawer';

import { NexthopFields } from './NexthopFields';
import { RouteFormFields } from './RouteFormFields';
import {
  getCreateRoutePayload,
  getECMPRoutes,
  getECMPValidationError,
  getECMPWarningMessage,
  getInterfaceOptions,
  getOverlappingRoutes,
  getOverlapWarningMessage,
  getVPCLocalPrefixes,
  hasReachedNexthopQuota,
} from './utilities';

import type { EditableRoute } from '../utilities';
import type { NexthopOption } from './NexthopFields';
import type { CreateRouteFormValues } from './types';
import type { Route, VPC } from '@linode/api-v4';

/**
 * Max custom routes that may target a single nexthop.
 */
const MAX_ROUTES_PER_NEXTHOP = 10;

type Props = {
  onClose: () => void;
  open: boolean;
  routes: Route[];
  routeTableId: number;
  vpc: VPC;
} & (
  | { mode: 'edit'; route?: EditableRoute }
  | { mode?: 'create'; route?: never }
);

export const RouteDrawer = (props: Props) => {
  const { onClose, open, vpc, routes, routeTableId, route, mode } = props;

  const isEdit = mode === 'edit';
  const title = isEdit ? 'Edit Route' : 'Add route';

  const {
    data: vpcIPs,
    isLoading: isInterfacesLoading,
    isError: isVPCIPsError,
  } = useVPCIPsQuery(vpc.id, {}, open);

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

  const {
    data: linodes,
    isLoading: isLinodesLoading,
    isError: isLinodesError,
  } = useAllLinodesQuery(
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

  // TODO: UIE-13588 - Add VPN Gateway options when the service becomes available.
  const vpnGatewayOptions: NexthopOption[] = [];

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

  const supportsIPv6 = Boolean(vpc.ipv6?.length);

  const schema = React.useMemo(
    () => getCreateRouteFormSchema({ localPrefixes, supportsIPv6 }),
    [localPrefixes, supportsIPv6]
  );

  const initialValues = React.useMemo<CreateRouteFormValues>(
    () =>
      isEdit && route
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
  const destinationSchema = React.useMemo(
    () => schema.pick(['destination']),
    [schema]
  );

  const form = useForm<CreateRouteFormValues>({
    defaultValues: initialValues,
    // The drawer stays mounted, so the form follows the route when it changes.
    values: initialValues,
    mode: 'onBlur',
    resolver: yupResolver(schema) as Resolver<CreateRouteFormValues>,
  });

  const {
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    reset: resetForm,
    setError,
    watch,
  } = form;

  const values = watch();
  const { destination, nexthop_type: nexthopType, nexthop } = values;
  // Keep the button current without triggering errors before fields are blurred.
  const isValid = schema.isValidSync(values);

  // Only compare valid destinations, so the banner never competes with a field error.
  const isDestinationValid = destinationSchema.isValidSync({ destination });

  // Exclude the current route from conflict checks while editing.
  const currentRouteId = isEdit ? route?.id : undefined;

  const ecmpRoutes = React.useMemo(
    () =>
      isDestinationValid
        ? getECMPRoutes(routes, destination, currentRouteId)
        : [],
    [isDestinationValid, routes, destination, currentRouteId]
  );
  const overlappingRoutes = React.useMemo(
    () =>
      isDestinationValid
        ? getOverlappingRoutes(routes, destination, currentRouteId)
        : [],
    [isDestinationValid, routes, destination, currentRouteId]
  );

  const ecmpValidationError = getECMPValidationError(
    ecmpRoutes,
    nexthopType,
    nexthop
  );

  const nexthopOptions =
    nexthopType === 'interface_id'
      ? interfaceOptions
      : nexthopType === 'vpn_gateway_id'
        ? vpnGatewayOptions
        : [];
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
  // TODO: UIE-13606 - Use the API results count once filtering by Nexthop ID and nexthop_type is supported.
  const {
    data: quotaRoutes,
    isPending: isQuotaPending,
    isError: isQuotaError,
  } = useAllRoutesQuery(routeTableId, {}, shouldValidateQuota);
  const isQuotaUnavailable =
    shouldValidateQuota && (isQuotaPending || isQuotaError);

  // TODO: UIE-13588 - Handle VPN Gateway loading states.
  const isNexthopLoading =
    nexthopType === 'interface_id' && (isInterfacesLoading || isLinodesLoading);

  // TODO: UIE-13588 - Extend quota validation to VPN Gateways when supported in the UI.
  const isNexthopAtQuota = hasReachedNexthopQuota(
    quotaRoutes ?? [],
    nexthopType,
    nexthop,
    MAX_ROUTES_PER_NEXTHOP
  );

  const quotaTarget =
    nexthopType === 'vpn_gateway_id' ? 'VPN Gateway instance' : 'interface';
  const nexthopQuotaError = `Next-hop limit reached for this ${quotaTarget} (max ${MAX_ROUTES_PER_NEXTHOP} routes per ${quotaTarget}).`;

  const warningMessage = ecmpRoutes.length
    ? getECMPWarningMessage(ecmpRoutes)
    : getOverlapWarningMessage(overlappingRoutes, destination);

  // Conditions that block submission beyond schema validity.
  const isSubmitBlocked =
    isNexthopLoading ||
    isPending ||
    isMutating ||
    isNexthopAtQuota ||
    isQuotaUnavailable ||
    Boolean(ecmpValidationError);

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
    if (!nexthop_type || isSubmitBlocked) {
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
    } catch (error) {
      const apiErrors = getAPIErrorOrDefault(error);
      setError('root', {
        message: apiErrors.map(({ reason }) => reason).join(' '),
      });
      for (const { field, reason } of apiErrors) {
        if (
          field === 'label' ||
          field === 'description' ||
          field === 'destination' ||
          field === 'nexthop_type' ||
          field === 'nexthop'
        ) {
          setError(field, { message: reason, type: 'server' });
        }
      }
    }
  };

  const hasQueryError =
    open &&
    (isVPCIPsError ||
      (linodeIds.length > 0 && isLinodesError) ||
      (shouldValidateQuota && isQuotaError));

  return (
    <Drawer
      aria-label={title}
      data-testid={`${isEdit ? 'edit' : 'create'}-route-drawer`}
      onClose={handleClose}
      open={open}
    >
      <div slot="header">{title}</div>
      <div slot="body">
        {hasQueryError ? (
          <NotificationBanner
            text="Something went wrong. Please try again later."
            type="error"
          />
        ) : (
          <>
            {errors.root?.message && (
              <NotificationBanner
                style={{ marginBottom: Spacing.S12 }}
                text={errors.root.message}
                type="error"
              />
            )}
            <FormProvider {...form}>
              <form noValidate onSubmit={handleSubmit(onSubmit)}>
                <Box spacing={Spacing.S16}>
                  <RouteFormFields
                    destinationError={
                      ecmpValidationError?.field === 'destination'
                        ? ecmpValidationError.message
                        : undefined
                    }
                  />
                  {warningMessage && (
                    <NotificationBanner text={warningMessage} type="info" />
                  )}
                  <NexthopFields
                    isEdit={isEdit}
                    isNexthopLoading={isNexthopLoading}
                    nexthopError={
                      isNexthopAtQuota
                        ? nexthopQuotaError
                        : ecmpValidationError?.field === 'nexthop'
                          ? ecmpValidationError.message
                          : undefined
                    }
                    nexthopOptions={nexthopOptions}
                    nexthopTypeError={
                      ecmpValidationError?.field === 'nexthop_type'
                        ? ecmpValidationError.message
                        : undefined
                    }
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
                      disabled={
                        !isDirty || !isValid || isSubmitting || isSubmitBlocked
                      }
                      processing={isMutating || isSubmitting}
                      type="submit"
                      variant="primary"
                    >
                      {isEdit ? 'Save' : 'Add route'}
                    </Button>
                  </DrawerInlineActions>
                </Box>
              </form>
            </FormProvider>
          </>
        )}
      </div>
    </Drawer>
  );
};
