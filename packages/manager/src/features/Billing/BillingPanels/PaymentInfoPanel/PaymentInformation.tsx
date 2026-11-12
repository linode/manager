import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { deletePaymentMethod } from '@linode/api-v4/lib/account';
import { accountQueries } from '@linode/queries';
import { Typography } from '@linode/ui';
import Grid from '@mui/material/Grid';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import * as React from 'react';

import { DeletePaymentMethodDialog } from 'src/components/PaymentMethodRow/DeletePaymentMethodDialog';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { PaymentMethods } from 'src/features/Billing/BillingPanels/PaymentInfoPanel/PaymentMethods';
import { ADD_PAYMENT_METHOD } from 'src/features/Billing/constants';
import { useBillingPermissions } from 'src/features/Billing/permissions/useBillingPermissions';

import {
  BillingActionButton,
  BillingBox,
  BillingPaper,
} from '../../BillingDetail';
import { AddPaymentMethodDrawer } from './AddPaymentMethodDrawer/AddPaymentMethodDrawer';

import type { Profile } from '@linode/api-v4';
import type { PaymentMethod } from '@linode/api-v4/lib/account';
import type { APIError } from '@linode/api-v4/lib/types';
import type { BillingSearch } from 'src/routes/billing';
interface Props {
  error?: APIError[] | null;
  isAkamaiCustomer: boolean;
  loading: boolean;
  paymentMethods: PaymentMethod[] | undefined;
  profile: Profile | undefined;
}

const PaymentInformation = (props: Props) => {
  const { error, isAkamaiCustomer, loading, paymentMethods, profile } = props;
  const search = useSearch({
    from: '/billing',
  });
  const [addDrawerOpen, setAddDrawerOpen] = React.useState<boolean>(false);
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] =
    React.useState<boolean>(false);
  const [deleteError, setDeleteError] = React.useState<string | undefined>();
  const [deleteLoading, setDeleteLoading] = React.useState<boolean>(false);
  const [deletePaymentMethodSelection, setDeletePaymentMethodSelection] =
    React.useState<PaymentMethod | undefined>();
  const queryClient = useQueryClient();
  const addPaymentMethodRouteMatch = search.action === 'add-payment-method';

  const isChildUserType = profile?.user_type === 'child';

  const { data: permissions, isLoading: isPermissionsLoading } =
    useBillingPermissions('account', ['create_payment_method']);

  const isReadOnly =
    isPermissionsLoading ||
    !permissions?.create_payment_method ||
    isChildUserType;

  const doDelete = () => {
    setDeleteLoading(true);
    deletePaymentMethod(deletePaymentMethodSelection!.id)
      .then(() => {
        setDeleteLoading(false);
        closeDeleteDialog();
        queryClient.invalidateQueries({
          queryKey: accountQueries.paymentMethods.queryKey,
        });
      })
      .catch((e: APIError[]) => {
        setDeleteLoading(false);
        setDeleteError(
          getAPIErrorOrDefault(e, 'Unable to delete payment method.')[0].reason
        );
      });
  };

  const openAddDrawer = React.useCallback(() => setAddDrawerOpen(true), []);

  const closeAddDrawer = React.useCallback(() => {
    setAddDrawerOpen(false);
    navigate({
      to: '/billing',
      search: (prev: BillingSearch) => ({
        ...prev,
        action: prev.action === 'add-payment-method' ? undefined : prev.action,
      }),
    });
  }, [navigate]);

  const openDeleteDialog = (method: PaymentMethod) => {
    setDeleteError(undefined);
    setDeletePaymentMethodSelection(method);
    setDeleteDialogOpen(true);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
  };

  React.useEffect(() => {
    if (addPaymentMethodRouteMatch) {
      openAddDrawer();
    } else {
      closeAddDrawer();
    }
  }, [addPaymentMethodRouteMatch, openAddDrawer]);

  return (
    <Grid
      size={{
        md: 6,
        xs: 12,
      }}
    >
      <BillingPaper data-qa-billing-summary variant="outlined">
        <BillingBox>
          <Typography variant="h3">Payment Methods</Typography>
          {!isAkamaiCustomer ? (
            <BillingActionButton
              data-testid="payment-info-add-payment-method"
              disabled={isReadOnly}
              disableFocusRipple
              disableRipple
              disableTouchRipple
              onClick={() =>
                navigate({
                  to: '/billing',
                  search: (prev) => ({
                    ...prev,
                    action: 'add-payment-method',
                  }),
                })
              }
              tooltipText={
                isPermissionsLoading
                  ? undefined
                  : getRestrictedResourceText({
                      includeContactInfo: false,
                      isChildUserType,
                      resourceType: 'Account',
                    })
              }
            >
              {ADD_PAYMENT_METHOD}
            </BillingActionButton>
          ) : null}
        </BillingBox>
        {!isAkamaiCustomer ? (
          <PaymentMethods
            error={error}
            isChildUser={isChildUserType}
            loading={loading}
            openDeleteDialog={openDeleteDialog}
            paymentMethods={paymentMethods}
          />
        ) : (
          <Typography data-testid="akamai-customer-text">
            Payment method is determined by your contract with Akamai
            Technologies.
            <br />
            Contact your representative with questions.
          </Typography>
        )}
        <AddPaymentMethodDrawer
          onClose={closeAddDrawer}
          open={addDrawerOpen}
          paymentMethods={paymentMethods}
        />
        <DeletePaymentMethodDialog
          error={deleteError}
          loading={deleteLoading}
          onClose={closeDeleteDialog}
          onDelete={doDelete}
          open={deleteDialogOpen}
          paymentMethod={deletePaymentMethodSelection}
        />
      </BillingPaper>
    </Grid>
  );
};

export default React.memo(PaymentInformation);
