import { toast } from '@akamai/cds-components/notification-toast';
import { Button, Modal } from '@akamai/cds-components/react';
import { Spacing } from '@akamai/cds-tokens';
import { useDeleteRouteMutation } from '@linode/queries';
import * as React from 'react';

import { ErrorState } from 'src/features/IAM/Shared/ErrorState/ErrorState';

import type { Route } from '@linode/api-v4';

interface Props {
  onClose: () => void;
  onSuccess?: () => void;
  open: boolean;
  route: Route | undefined;
  routeTableId: number;
}

export const DeleteRouteConfirmationDialog = (props: Props) => {
  const { onClose: _onClose, onSuccess, open, route, routeTableId } = props;

  const {
    error,
    isPending,
    mutateAsync: deleteRoute,
    reset,
  } = useDeleteRouteMutation(routeTableId, route?.id ?? -1);

  const onClose = () => {
    reset(); // resets the error state of the useMutation
    _onClose();
  };

  const onDelete = async () => {
    await deleteRoute();
    toast.open({
      text: `Route deleted`,
      type: 'success',
    });
    onClose();
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <Modal onModalClosed={onClose} open={open} role="dialog" size="small">
      <span slot="title">Delete route</span>
      <div slot="body">
        Are you sure you want to delete the route{' '}
        <strong>
          {route?.label} {route?.destination}
        </strong>
        ? This action cannot be undone.
        {error && <ErrorState />}
      </div>
      <div
        slot="actions"
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: Spacing.S8,
          marginTop: Spacing.S16,
          alignItems: 'center',
        }}
      >
        <Button
          onClick={onClose}
          style={{ marginRight: Spacing.S8 }}
          variant="link"
        >
          Cancel
        </Button>
        <Button onClick={onDelete} processing={isPending} variant="primary">
          Delete route
        </Button>
      </div>
    </Modal>
  );
};
