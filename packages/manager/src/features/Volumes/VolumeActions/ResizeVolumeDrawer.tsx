import { useResizeVolumeMutation, useVolumeTypesQuery } from '@linode/queries';
import { ActionsPanel, Drawer, Notice } from '@linode/ui';
import { ResizeVolumeSchema } from '@linode/validation';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import React from 'react';

import { Link } from 'src/components/Link';
import { useVolumePermissions } from 'src/features/Volumes/permissions/useVolumePermissions';
import { useEventsPollingActions } from 'src/queries/events/events';
import {
  handleFieldErrors,
  handleGeneralErrors,
} from 'src/utilities/formikErrorUtils';
import { PRICES_RELOAD_ERROR_NOTICE_TEXT } from 'src/utilities/pricing/constants';

import { PricePanel } from '../shared/components/PricePanel';
import { SizeField } from '../shared/components/SizeField';

import type { APIError, Volume } from '@linode/api-v4';

interface Props {
  isFetching?: boolean;
  onClose: () => void;
  open: boolean;
  volume: undefined | Volume;
  volumeError?: APIError[] | null;
}

export const ResizeVolumeDrawer = (props: Props) => {
  const { isFetching, onClose: _onClose, open, volume, volumeError } = props;

  const { data: permissions, isLoading: isPermissionsLoading } =
    useVolumePermissions(
      'volume',
      ['resize_volume'],
      volume?.id,
      volume?.id !== undefined
    );
  const canResizeVolume = permissions.resize_volume;
  const isVolumeAttached = volume?.linode_id || volume?.linode_label;

  const { mutateAsync: resizeVolume } = useResizeVolumeMutation();

  const { checkForNewEvents } = useEventsPollingActions();

  const validationSchema = ResizeVolumeSchema(volume?.size ?? -1);

  const { enqueueSnackbar } = useSnackbar();

  const { data: types, isError, isLoading } = useVolumeTypesQuery();

  const isInvalidPrice = !types || isError;

  const {
    dirty,
    errors,
    handleBlur,
    handleChange,
    handleSubmit,
    isSubmitting,
    resetForm,
    status: error,
    values,
  } = useFormik({
    enableReinitialize: true,
    initialValues: { size: volume?.size },
    onSubmit: (values, { setErrors, setStatus, setSubmitting }) => {
      setSubmitting(true);

      resizeVolume({ size: Number(values.size), volumeId: volume?.id ?? -1 })
        .then((_) => {
          setSubmitting(false);
          checkForNewEvents();
          enqueueSnackbar(`Volume scheduled to be resized.`, {
            variant: 'success',
          });
          onClose();
        })
        .catch((errorResponse) => {
          setSubmitting(false);
          handleFieldErrors(setErrors, errorResponse);
          handleGeneralErrors(
            setStatus,
            errorResponse,
            `Unable to resize this volume at this time. Please try again later.`
          );
        });
    },
    validationSchema,
  });

  const onClose = () => {
    _onClose();
    resetForm();
  };

  return (
    <Drawer
      error={volumeError}
      isFetching={isFetching}
      onClose={onClose}
      open={open}
      title="Resize Volume"
    >
      <form onSubmit={handleSubmit}>
        {!isPermissionsLoading && !canResizeVolume && (
          <Notice
            spacingBottom={0}
            text="You don't have permission to resize this volume."
            variant="error"
          />
        )}
        {error && <Notice text={error} variant="error" />}
        <SizeField
          disabled={!canResizeVolume}
          error={errors.size}
          name="size"
          onBlur={handleBlur}
          onChange={handleChange}
          regionId={volume?.region ?? ''}
          resize={volume?.size}
          value={values.size ?? -1}
        />
        <PricePanel
          currentSize={volume?.size ?? -1}
          regionId={volume?.region ?? ''}
          value={values.size ?? -1}
        />

        {isVolumeAttached && (
          <Notice spacingTop={16} text="" variant="warning">
            Detach this volume from a Linode before resizing to prevent data
            loss. For maximum safety, power off the Linode first.{' '}
            <Link
              external
              to="https://techdocs.akamai.com/cloud-computing/docs/resize-a-volume"
            >
              Learn more about volume resizing.
            </Link>
          </Notice>
        )}

        <ActionsPanel
          primaryButtonProps={{
            disabled: !canResizeVolume || !dirty || isInvalidPrice,
            label: 'Resize Volume',
            loading: isSubmitting,
            tooltipText:
              !isLoading && isInvalidPrice
                ? PRICES_RELOAD_ERROR_NOTICE_TEXT
                : '',
            type: 'submit',
          }}
          secondaryButtonProps={{
            label: 'Cancel',
            onClick: onClose,
          }}
        />
      </form>
    </Drawer>
  );
};
