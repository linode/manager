import { useAccountSettings, useProfile } from '@linode/queries';
import {
  Box,
  Button,
  CircleProgress,
  Notice,
  Paper,
  Stack,
  Typography,
} from '@linode/ui';
import { enqueueSnackbar } from 'notistack';
import * as React from 'react';

import { Link } from 'src/components/Link';
import { TypeToConfirmDialog } from 'src/components/TypeToConfirmDialog/TypeToConfirmDialog';
import { useCancelObjectStorageMutation } from 'src/queries/object-storage/queries';

import { useAccountPermissions } from './permissions/useAccountPermissions';

export const ObjectStorageSettings = () => {
  const { data: profile } = useProfile();
  const { data: accountSettings, isLoading } = useAccountSettings();

  const { data: permissions, isLoading: isPermissionsLoading } =
    useAccountPermissions('account', ['update_account_settings']);

  const {
    error,
    isPending: isCancelLoading,
    mutateAsync: cancelObjectStorage,
    reset,
  } = useCancelObjectStorageMutation();

  const username = profile?.username;

  const [isCancelDialogOpen, setIsCancelDialogOpen] =
    React.useState<boolean>(false);

  const handleCloseCancelDialog = () => {
    setIsCancelDialogOpen(false);
    reset();
  };

  const handleCancelObjectStorage = () => {
    cancelObjectStorage().then(() => {
      handleCloseCancelDialog();
      enqueueSnackbar('Object Storage successfully canceled.', {
        variant: 'success',
      });
    });
  };

  if (isLoading) {
    return <CircleProgress />;
  }

  return (
    <>
      <Paper data-testid="object-storage" id="object-storage">
        <Typography variant="h2">Object Storage</Typography>
        {accountSettings?.object_storage === 'active' ? (
          <Stack mt={1} spacing={2}>
            <Typography variant="body1">
              Object Storage is enabled on your account. Upon cancellation, all
              Object Storage Access Keys will be revoked, all buckets will be
              removed, and their objects deleted.
            </Typography>
            <Box>
              <Button
                buttonType="outlined"
                disabled={
                  isPermissionsLoading || !permissions.update_account_settings
                }
                onClick={() => setIsCancelDialogOpen(true)}
              >
                Cancel Object Storage
              </Button>
            </Box>
          </Stack>
        ) : (
          <Typography variant="body1">
            Content storage and delivery for unstructured data. Great for
            multimedia, static sites, software delivery, archives, and data
            backups. <br />
            To get started with Object Storage, create a{' '}
            <Link to="/object-storage/buckets">Bucket</Link> or an{' '}
            <Link to="/object-storage/access-keys">Access Key.</Link>{' '}
            <Link to="https://www.linode.com/docs/platform/object-storage/">
              Learn more
            </Link>
            .
          </Typography>
        )}
      </Paper>
      <TypeToConfirmDialog
        entity={{
          action: 'cancellation',
          name: username,
          primaryBtnText: 'Confirm Cancellation',
          subType: 'ObjectStorage',
          type: 'AccountSetting',
        }}
        errors={error}
        label="Username"
        loading={isCancelLoading}
        onClick={handleCancelObjectStorage}
        onClose={handleCloseCancelDialog}
        open={isCancelDialogOpen}
        title="Cancel Object Storage"
      >
        <Notice variant="warning">
          <Typography sx={{ fontSize: '0.875rem' }}>
            <strong>Warning:</strong> Canceling Object Storage will permanently
            delete all buckets and their objects. Object Storage Access Keys
            will be revoked.
          </Typography>
        </Notice>
      </TypeToConfirmDialog>
    </>
  );
};
