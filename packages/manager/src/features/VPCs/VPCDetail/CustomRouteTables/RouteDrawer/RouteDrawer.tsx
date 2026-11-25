import { toast } from '@akamai/cds-components/notification-toast';
import { Button, NotificationBanner } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import {
  useAllRoutesQuery,
  useCreateRouteMutation,
  useUpdateRouteMutation,
} from '@linode/queries';
import * as React from 'react';
import { FormProvider } from 'react-hook-form';

import { Box } from 'src/features/VPCs/components/Box/Box';
import { DismissibleNotificationBanner } from 'src/features/VPCs/components/DismissibleNotificationBanner/DismissibleNotificationBanner';
import {
  Drawer,
  DrawerInlineActions,
} from 'src/features/VPCs/components/Drawer';

import { NexthopFields } from './NexthopFields';
import { RouteFormFields } from './RouteFormFields';
import { useNexthopOptions } from './useNexthopOptions';
import { useRouteForm } from './useRouteForm';
import { useRouteValidation } from './useRouteValidation';
import { getCreateRoutePayload, isRouteFormField } from './utilities';

import type { EditableRoute } from '../utilities';
import type { CreateRouteFormValues } from './types';
import type { VPC } from '@linode/api-v4';

type Props = {
  onClose: () => void;
  open: boolean;
  routeTableId: number;
  vpc: VPC;
} & (
  | { mode: 'edit'; route?: EditableRoute }
  | { mode?: 'create'; route?: never }
);

export const RouteDrawer = (props: Props) => {
  const { onClose, open, vpc, routeTableId, route, mode } = props;

  const isEdit = mode === 'edit';
  const title = isEdit ? 'Edit Route' : 'Add route';

  // --- Existing routes ---

  // Validate against every route in the table, not just the page shown in the table.
  // TODO: UIE-13606 - Filter on the API once it supports Nexthop ID and nexthop_type.
  const {
    data: routes = [],
    isError: isRoutesError,
    isPending: isRoutesPending,
  } = useAllRoutesQuery(routeTableId, {}, open);

  // --- Form ---

  const { form, initialValues, isValid, schema, values } = useRouteForm({
    route: isEdit ? route : undefined,
    routes,
    vpc,
  });
  const {
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    reset: resetForm,
    setError,
  } = form;

  // --- Nexthop options and validation ---

  const {
    isError: isNexthopOptionsError,
    isNexthopLoading,
    nexthopOptions,
  } = useNexthopOptions({
    enabled: open,
    nexthopType: values.nexthop_type,
    vpcId: vpc.id,
  });

  const { fieldErrors, isBlocked, warningMessage } = useRouteValidation({
    currentRouteId: isEdit ? route?.id : undefined,
    initialValues,
    routes,
    schema,
    values,
  });

  const hasQueryError = open && (isNexthopOptionsError || isRoutesError);

  // --- Submit ---

  const createMutation = useCreateRouteMutation(routeTableId);
  const updateMutation = useUpdateRouteMutation(routeTableId, route?.id ?? -1);
  const {
    isPending: isMutating,
    mutateAsync: createOrUpdateRoute,
    reset: resetMutation,
  } = isEdit ? updateMutation : createMutation;

  const isSubmitBlocked =
    isRoutesPending || isNexthopLoading || isMutating || isBlocked;

  const handleClose = () => {
    if (!open) {
      return;
    }
    resetForm(initialValues);
    resetMutation();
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
      await createOrUpdateRoute(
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
        if (isRouteFormField(field)) {
          setError(field, { message: reason, type: 'server' });
        }
      }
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
                  <RouteFormFields destinationError={fieldErrors.destination} />
                  {warningMessage && (
                    <DismissibleNotificationBanner
                      bannerId="vpc_route_drawer_notification"
                      options={{ label: 'vpc_route_drawer_notification' }}
                      preferenceKey="vpc_route_drawer_notification"
                      text={warningMessage}
                      type="info"
                    />
                  )}
                  <NexthopFields
                    isEdit={isEdit}
                    isNexthopLoading={isNexthopLoading}
                    nexthopError={fieldErrors.nexthop}
                    nexthopOptions={nexthopOptions}
                    nexthopTypeError={fieldErrors.nexthop_type}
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
