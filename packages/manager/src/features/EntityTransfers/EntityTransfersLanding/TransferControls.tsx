import { useNavigate } from '@tanstack/react-router';
import * as React from 'react';

import { ConfirmTransferDialog } from './ConfirmTransferDialog';
import {
  StyledLabelWrapperGrid,
  StyledReviewButton,
  StyledRootGrid,
  StyledTextField,
  StyledTransferButton,
  StyledTransferGrid,
  StyledTransferWrapperGrid,
  StyledTypography,
} from './TransferControls.styles';

import type { EntityTransferPermission } from '../permissions/catalog';

interface Props {
  isPermissionsLoading?: boolean;
  permissions: Partial<Record<EntityTransferPermission, boolean>>;
}

export const TransferControls = React.memo((props: Props) => {
  const { isPermissionsLoading, permissions } = props;

  const [token, setToken] = React.useState('');
  const [confirmDialogOpen, setConfirmDialogOpen] = React.useState(false);

  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setToken(e.target.value);
  };

  const handleCloseDialog = () => {
    setConfirmDialogOpen(false);
    // I don't love the UX here but it seems better than leaving a token in the input
    setTimeout(() => setToken(''), 150);
  };

  const handleCreateTransfer = () =>
    navigate({
      to: '/service-transfers/create',
    });

  const isAcceptDisabled =
    isPermissionsLoading || !permissions.accept_service_transfer;

  return (
    <>
      <StyledRootGrid
        alignItems="center"
        container
        justifyContent="space-between"
        spacing={2}
        wrap="nowrap"
      >
        <StyledLabelWrapperGrid alignItems="center" container wrap="nowrap">
          <StyledTypography>
            <strong>Receive a Service Transfer</strong>
          </StyledTypography>
          <StyledTransferWrapperGrid
            alignItems="center"
            container
            direction="row"
          >
            <StyledTextField
              disabled={isAcceptDisabled}
              hideLabel
              label="Receive a Service Transfer"
              onChange={handleInputChange}
              placeholder="Enter a token"
              value={token}
            />
            <StyledReviewButton
              buttonType="primary"
              disabled={isAcceptDisabled || token === ''}
              onClick={() => setConfirmDialogOpen(true)}
              tooltipText={
                !isPermissionsLoading && !permissions.accept_service_transfer
                  ? 'You do not have permission to receive service transfers.'
                  : 'Enter a service transfer token to review the details and accept the transfer.'
              }
            >
              Review Details
            </StyledReviewButton>
          </StyledTransferWrapperGrid>
        </StyledLabelWrapperGrid>
        <StyledTransferGrid>
          <StyledTransferButton
            buttonType="primary"
            disabled={
              isPermissionsLoading || !permissions.create_service_transfer
            }
            onClick={handleCreateTransfer}
          >
            Make a Service Transfer
          </StyledTransferButton>
        </StyledTransferGrid>
      </StyledRootGrid>
      <ConfirmTransferDialog
        onClose={handleCloseDialog}
        open={confirmDialogOpen}
        token={token}
      />
    </>
  );
});
