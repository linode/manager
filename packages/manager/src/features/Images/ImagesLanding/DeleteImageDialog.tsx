import { getAPIErrorOrDefault } from '@akamai/compute-ui-core/api';
import { useDeleteImageMutation, useImageQuery } from '@linode/queries';
import { Notice } from '@linode/ui';
import { useSnackbar } from 'notistack';
import React from 'react';

import { TypeToConfirmDialog } from 'src/components/TypeToConfirmDialog/TypeToConfirmDialog';
import { getRestrictedResourceText } from 'src/features/Account/utils';
import { useImagePermissions } from 'src/features/Images/permissions/useImagePermissions';

interface Props {
  imageId: string | undefined;
  onClose: () => void;
  open: boolean;
}

export const DeleteImageDialog = (props: Props) => {
  const { imageId, open, onClose } = props;
  const { enqueueSnackbar } = useSnackbar();

  const {
    data: image,
    isLoading,
    error,
  } = useImageQuery(imageId ?? '', Boolean(imageId));

  const { data: permissions, isLoading: isPermissionsLoading } =
    useImagePermissions('image', ['delete_image'], imageId, open);

  const { mutateAsync: deleteImage, isPending } = useDeleteImageMutation({
    onSuccess() {
      enqueueSnackbar('Image has been scheduled for deletion.', {
        variant: 'info',
      });
      onClose();
    },
  });

  const handleDeleteImage = async () => {
    try {
      await deleteImage({ imageId: imageId ?? '' });
    } catch (error) {
      onClose();
      const errorText = getAPIErrorOrDefault(
        error,
        'There was an error deleting your image.'
      )[0].reason;
      enqueueSnackbar(errorText, { variant: 'error' });
    }
  };

  const isPendingUpload = image?.status === 'pending_upload';

  return (
    <TypeToConfirmDialog
      disableTypeToConfirmInput={
        isPermissionsLoading || !permissions.delete_image
      }
      entity={{
        type: 'Image',
        primaryBtnText: isPendingUpload ? 'Cancel Upload' : 'Delete',
        action: isPendingUpload ? 'cancellation' : 'deletion',
        name: image?.label,
      }}
      errors={error}
      isFetching={isLoading}
      label="Image Label"
      loading={isPending}
      onClick={handleDeleteImage}
      onClose={onClose}
      open={open}
      secondaryButtonProps={{
        label: isPendingUpload ? 'Keep Image' : 'Cancel',
      }}
      title={
        isPendingUpload
          ? 'Cancel Upload'
          : `Delete Image ${image?.label ?? imageId}`
      }
    >
      {!permissions.delete_image && !isPermissionsLoading && (
        <Notice
          text={getRestrictedResourceText({
            resourceType: 'Images',
            action: 'delete',
          })}
          variant="error"
        />
      )}
    </TypeToConfirmDialog>
  );
};
