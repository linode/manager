import {
  Button,
  NotificationBanner,
  Tooltip,
} from '@akamai/cds-components/react';
import { useRevokeInferenceApiKeyMutation } from '@linode/queries';
import { Box } from '@linode/ui';
import * as React from 'react';

import { ConfirmationDialog } from 'src/components/ConfirmationDialog/ConfirmationDialog';
import { CopyTooltip } from 'src/components/CopyTooltip/CopyTooltip';
import { TypeToConfirm } from 'src/components/TypeToConfirm/TypeToConfirm';

import { useInferenceApiKeyEntityPermissions } from '../hooks/useInferenceApiKeyPermissions';

import type { ApiKey } from '@linode/api-v4';

interface RevokeApiKeyDialogProps {
  apiKey: ApiKey | null;
  onClose: () => void;
  open: boolean;
}

export const RevokeApiKeyDialog = ({
  apiKey,
  onClose,
  open,
}: RevokeApiKeyDialogProps) => {
  const { can, reason } = useInferenceApiKeyEntityPermissions(apiKey?.id, open);
  const canRevoke = can('revoke_inference_api_key');
  const [confirmationText, setConfirmationText] = React.useState('');

  const { error, isPending, mutateAsync, reset } =
    useRevokeInferenceApiKeyMutation();

  const canConfirm =
    canRevoke &&
    apiKey?.status !== 'revoked' &&
    confirmationText === apiKey?.label;

  const handleConfirm = async () => {
    if (!apiKey || !canConfirm || isPending) {
      return;
    }

    try {
      await mutateAsync(apiKey.id);
      handleClose();
    } catch {
      return;
    }
  };

  const handleClose = () => {
    reset();
    setConfirmationText('');
    onClose();
  };

  const actions = (
    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
      <Button
        data-testid="revoke-api-key-cancel"
        onClick={handleClose}
        variant="secondary"
      >
        Cancel
      </Button>
      <Tooltip disabled={canRevoke} tooltipText={reason}>
        <span tabIndex={!canRevoke ? 0 : undefined}>
          <Button
            data-testid="revoke-api-key-confirm"
            disabled={!canConfirm}
            onClick={handleConfirm}
            processing={isPending}
            variant="danger"
          >
            Revoke API key
          </Button>
        </span>
      </Tooltip>
    </div>
  );

  return (
    <ConfirmationDialog
      actions={actions}
      aria-modal="true"
      error={error?.[0]?.reason}
      onClose={handleClose}
      open={open}
      role="alertdialog"
      title={`Revoke key ${apiKey?.label ?? ''}`}
    >
      <NotificationBanner
        style={{ marginBottom: '16px' }}
        text="Are you sure you want to revoke this key? This action cannot be undone."
        type="warning"
      />
      <TypeToConfirm
        confirmationText={
          <Box
            alignItems="center"
            component="span"
            display="inline-flex"
            gap={0.5}
          >
            <span>Confirm by typing the name of the API Key:</span>
            <Box
              component="span"
              sx={(theme) => ({
                backgroundColor:
                  theme.name === 'dark'
                    ? theme.tokens.color.Neutrals[70]
                    : theme.tokens.color.Neutrals[10],
                borderRadius: '4px',
                color: theme.palette.text.primary,
                fontFamily: theme.tokens.font.FontFamily.Code,
                px: 1,
                py: 0.25,
              })}
            >
              {apiKey?.label}
            </Box>
            <CopyTooltip copyableText={false} text={apiKey?.label ?? ''} />
          </Box>
        }
        expand
        hideInstructions
        label="API Key Name"
        onChange={(value) => setConfirmationText(value)}
        value={confirmationText}
        visible
      />
    </ConfirmationDialog>
  );
};
