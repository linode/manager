import { useDeleteVPCMutation } from '@linode/queries';
import { Notice } from '@linode/ui';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useSnackbar } from 'notistack';
import * as React from 'react';

import { TypeToConfirmDialog } from 'src/components/TypeToConfirmDialog/TypeToConfirmDialog';
import { useVPCPermissions } from 'src/features/VPCs/permissions/useVPCPermissions';

import type { APIError, VPC } from '@linode/api-v4';

interface Props {
  isFetching: boolean;
  onClose: () => void;
  open: boolean;
  vpc?: VPC;
  vpcError: APIError[] | null;
}

export const VPCDeleteDialog = (props: Props) => {
  const { isFetching, onClose, open, vpc, vpcError } = props;
  const { enqueueSnackbar } = useSnackbar();
  const {
    error,
    isPending,
    mutateAsync: deleteVPC,
    reset,
  } = useDeleteVPCMutation(vpc?.id ?? -1);
  const navigate = useNavigate();
  const location = useLocation();

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVPCPermissions(
      'vpc',
      ['delete_vpc'],
      vpc?.id,
      open && vpc?.id !== undefined
    );
  const canDeleteVPC = permissions.delete_vpc;
  const showDeleteDenied = !isPermissionsLoading && !canDeleteVPC;

  React.useEffect(() => {
    if (open) {
      reset();
    }
  }, [open, reset]);

  const onDeleteVPC = () => {
    deleteVPC().then(() => {
      enqueueSnackbar('VPC deleted successfully.', {
        variant: 'success',
      });
      onClose();
      if (location.pathname !== '/vpcs') {
        navigate({ to: '/vpcs' });
      }
    });
  };

  return (
    <TypeToConfirmDialog
      disableTypeToConfirmInput={isPermissionsLoading || !canDeleteVPC}
      entity={{
        action: 'deletion',
        name: vpc?.label,
        primaryBtnText: 'Delete',
        type: 'VPC',
        error: vpcError,
      }}
      errors={error}
      expand
      isFetching={isFetching}
      label="VPC Label"
      loading={isPending || isPermissionsLoading}
      onClick={onDeleteVPC}
      onClose={onClose}
      open={open}
      title={`Delete VPC${vpc ? ` ${vpc.label}` : ''}`}
    >
      {showDeleteDenied && (
        <Notice
          text={`You don't have permissions to delete ${vpc?.label}. Please contact an account administrator for details.`}
          variant="error"
        />
      )}
    </TypeToConfirmDialog>
  );
};
