import {
  Divider,
  Drawer,
  Notice,
  Stack,
  TooltipIcon,
  Typography,
} from '@linode/ui';
import Grid from '@mui/material/Grid';
import * as React from 'react';

import { LinearProgress } from 'src/components/LinearProgress';
import { MAXIMUM_PAYMENT_METHODS } from 'src/constants';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useDelegationRole } from 'src/features/Billing/hooks/useDelegationRole';
import { useBillingPermissions } from 'src/features/Billing/permissions/useBillingPermissions';

import { GooglePayChip } from '../GooglePayChip';
import { PayPalChip } from '../PayPalChip';
import { PayPalErrorBoundary } from '../PayPalErrorBoundary';
import { AddCreditCardForm } from './AddCreditCardForm';

import type { PaymentMethod } from '@linode/api-v4/lib/account';
import type { NoticeVariant } from '@linode/ui';
import type { VariantType } from 'notistack';

interface Props {
  onClose: () => void;
  open: boolean;
  paymentMethods: PaymentMethod[] | undefined;
}

export interface PaymentMessage {
  text: string;
  variant: VariantType;
}

const sxTooltipIcon = {
  '& svg': {
    height: '28px',
    width: '28px',
  },
  '&:hover': {
    opacity: 0.7,
  },
};

export const AddPaymentMethodDrawer = (props: Props) => {
  const { onClose, open, paymentMethods } = props;
  const { isChildUserType } = useDelegationRole();
  const [isProcessing, setIsProcessing] = React.useState<boolean>(false);
  const [noticeMessage, setNoticeMessage] = React.useState<
    PaymentMessage | undefined
  >(undefined);

  const { data: permissions, isLoading: isPermissionsLoading } =
    useBillingPermissions('account', ['create_payment_method']);

  const isReadOnly =
    isPermissionsLoading ||
    !permissions?.create_payment_method ||
    isChildUserType;

  React.useEffect(() => {
    if (open) {
      setIsProcessing(false);
      setNoticeMessage(undefined);
    }
  }, [open]);

  const setMessage = (message: PaymentMessage) => {
    setNoticeMessage(message);
  };

  const renderError = (errorMsg: string) => {
    return (
      <TooltipIcon
        status="warning"
        sxTooltipIcon={sxTooltipIcon}
        text={errorMsg}
      />
    );
  };

  const hasMaxPaymentMethods = paymentMethods
    ? paymentMethods.length >= MAXIMUM_PAYMENT_METHODS
    : false;

  const disabled = isProcessing || hasMaxPaymentMethods || isReadOnly;

  return (
    <Drawer onClose={onClose} open={open} title="Add Payment Method">
      {isProcessing && (
        <LinearProgress
          sx={{
            height: 5,
            marginBottom: 2,
            width: '100%',
          }}
        />
      )}
      {isReadOnly && !isPermissionsLoading && (
        <Grid size={12}>
          <Notice
            text={getRestrictedResourceText({
              isChildUserType,
              resourceType: 'Account',
            })}
            variant="error"
          />
        </Grid>
      )}
      {hasMaxPaymentMethods && (
        <Notice
          text="You reached the maximum number of payment methods on your account. Delete an existing payment method to add a new one."
          variant="warning"
        />
      )}
      {noticeMessage && (
        <Notice
          text={noticeMessage.text}
          variant={noticeMessage.variant as NoticeVariant}
        />
      )}
      <Stack divider={<Divider />} spacing={2.5}>
        <Stack
          alignItems="center"
          direction="row"
          justifyContent="space-between"
          spacing={2}
        >
          <Stack>
            <Typography variant="h3">Google Pay</Typography>
            <Typography>
              You&rsquo;ll be taken to Google Pay to complete sign up.
            </Typography>
          </Stack>
          {!isReadOnly && (
            <GooglePayChip
              disabled={disabled}
              onClose={onClose}
              renderError={renderError}
              setMessage={setMessage}
              setProcessing={setIsProcessing}
            />
          )}
        </Stack>
        <Stack
          alignItems="center"
          direction="row"
          justifyContent="space-between"
          spacing={2}
        >
          <Stack>
            <Typography variant="h3">PayPal</Typography>
            <Typography>
              You&rsquo;ll be taken to PayPal to complete sign up.
            </Typography>
          </Stack>
          {!isReadOnly && (
            <PayPalErrorBoundary renderError={renderError}>
              <PayPalChip
                disabled={disabled}
                onClose={onClose}
                renderError={renderError}
                setMessage={setMessage}
                setProcessing={setIsProcessing}
              />
            </PayPalErrorBoundary>
          )}
        </Stack>
        <Stack>
          <Typography variant="h3">Credit Card</Typography>
          <AddCreditCardForm disabled={disabled} onClose={onClose} />
        </Stack>
      </Stack>
    </Drawer>
  );
};
