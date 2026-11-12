import { LoadingSpinner } from '@akamai/cds-components/react/LoadingSpinner';
import { ActionsPanel, Box, Notice } from '@linode/ui';
import { styled } from '@mui/material/styles';
import * as React from 'react';

import { ConfirmationDialog } from 'src/components/ConfirmationDialog/ConfirmationDialog';
import { CopyableTextField } from 'src/components/CopyableTextField/CopyableTextField';
import { useRegionLabelLookup } from 'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup';

import { CopyableList } from '../../shared/components/CopyableList/CopyableList';
import { CopyAllEndpointHostnames } from '../EndpointHostnames/CopyAllEndpointHostnames';

import type { ObjectStorageKey } from '@linode/api-v4';

interface Props {
  objectStorageKey: ObjectStorageKey;
  onClose: () => void;
  open: boolean;
  title: string;
}

const renderActions = (
  onClose: () => void,
  modalConfirmationButtonText: string
) => (
  <ActionsPanel
    primaryButtonProps={{
      'data-testid': 'confirm',
      label: modalConfirmationButtonText,
      onClick: onClose,
    }}
  />
);

export const AccessKeySecretTokenDialog = (props: Props) => {
  const { objectStorageKey, onClose, open, title } = props;

  const { regionLabelLookup, isLoading: isRegionLabelLookupLoading } =
    useRegionLabelLookup();

  const modalConfirmationButtonText = 'I Have Saved My Secret Key';

  const regionEndpointLabels =
    objectStorageKey.regions.map(
      (region) => `${regionLabelLookup.get(region.id)}: ${region.s3_endpoint}`
    ) ?? [];

  const actions = renderActions(onClose, modalConfirmationButtonText);

  return (
    <ConfirmationDialog
      actions={actions}
      disableEscapeKeyDown
      fullWidth
      maxWidth="sm"
      onClose={onClose}
      open={open}
      sx={() => ({
        '.MuiPaper-root': {
          overflow: 'hidden',
        },
      })}
      title={title}
    >
      <StyledNotice
        spacingTop={8}
        text={`Your keys have been generated. For security purposes, we can only display your secret key once, after which it can\u{2019}t be recovered. Be sure to keep it in a safe place.`}
        variant="warning"
      />
      <div>
        <CopyAllEndpointHostnames
          hideShowAll={
            isRegionLabelLookupLoading || regionEndpointLabels.length <= 1
          }
          text={regionEndpointLabels.join('\n')}
        />
      </div>
      {isRegionLabelLookupLoading ? (
        <LoadingSpinner />
      ) : (
        <CopyableList values={regionEndpointLabels} />
      )}

      <Box marginBottom="16px">
        <CopyableTextField
          expand
          label={'Access Key'}
          showDownloadIcon
          spellCheck={false}
          value={objectStorageKey.access_key || ''}
        />
      </Box>
      <Box marginBottom="16px">
        <CopyableTextField
          expand
          label={'Secret Key'}
          showDownloadIcon
          spellCheck={false}
          value={objectStorageKey.secret_key || ''}
        />
      </Box>
    </ConfirmationDialog>
  );
};

const StyledNotice = styled(Notice, {
  label: 'StyledNotice',
})(() => ({
  '& .noticeText': {
    color: 'inherit',
    fontFamily: 'inherit',
    fontSize: '0.875rem',
    lineHeight: 'inherit',
  },
}));
