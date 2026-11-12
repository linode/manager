import {
  Button,
  Checkbox,
  DateField,
  Drawer,
  FormError,
  FormField,
  FormLabel,
  NotificationBanner,
  RadioButton,
  RadioGroup,
  TextArea,
  TextField,
  Tooltip,
} from '@akamai/cds-components/react';
import { useCreateInferenceApiKeyMutation } from '@linode/queries';
import { Box, Stack, Typography } from '@linode/ui';
import { DateTime } from 'luxon';
import React from 'react';

import { SecretTokenDialog } from 'src/features/Profile/SecretTokenDialog/SecretTokenDialog';

import { useInferenceAccountPermissions } from '../hooks/useInferenceApiKeyPermissions';
import { useInferencePlatform } from '../InferencePlatformContext';

interface CreateApiKeyDrawerProps {
  onClose: () => void;
  open: boolean;
}

type ExpiryOption = '3months' | '6months' | 'custom' | 'never';

const LABEL_MAX_LENGTH = 255;

const getExpiryDate = (
  option: ExpiryOption,
  customDate: DateTime | null
): null | string => {
  if (option === 'never') return null;
  if (option === 'custom' && customDate) {
    return customDate.toISO();
  }

  const months = option === '6months' ? 6 : 3;
  return DateTime.now().plus({ months }).toISO();
};

export const CreateApiKeyDrawer = ({
  onClose,
  open,
}: CreateApiKeyDrawerProps) => {
  const { can, reason } = useInferenceAccountPermissions();
  const canCreate = can('create_inference_api_key');
  const { models } = useInferencePlatform();
  const sortedModels = React.useMemo(
    () => [...models].sort((a, b) => a.id.localeCompare(b.id)),
    [models]
  );
  const allModelIds = React.useMemo(
    () => sortedModels.map((m) => m.id),
    [sortedModels]
  );

  const [label, setLabel] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [expiry, setExpiry] = React.useState<ExpiryOption>('6months');
  const [customExpiryDate, setCustomExpiryDate] =
    React.useState<DateTime | null>(null);
  const [createdApiKey, setCreatedApiKey] = React.useState<null | string>(null);
  const [validationError, setValidationError] = React.useState<null | string>(
    null
  );
  // Default: all models allowed. When the user unchecks "All", they can
  // pick a subset. Empty array while "All" is checked means "send ['*']".
  const [allModelsAllowed, setAllModelsAllowed] = React.useState(true);
  const [selectedModels, setSelectedModels] = React.useState<string[]>([]);

  const toggleModel = (modelId: string, checked: boolean) => {
    setSelectedModels((prev) =>
      checked ? [...prev, modelId] : prev.filter((id) => id !== modelId)
    );
  };

  const {
    error: apiError,
    isPending: isSubmitting,
    mutateAsync: createApiKey,
    reset,
  } = useCreateInferenceApiKeyMutation();

  const handleClose = () => {
    setLabel('');
    setDescription('');
    setExpiry('6months');
    setCustomExpiryDate(null);
    setValidationError(null);
    setAllModelsAllowed(true);
    setSelectedModels([]);
    reset();
    onClose();
  };

  const handleSecretDialogClose = () => {
    setCreatedApiKey(null);
    handleClose();
  };

  const isLabelTooLong = label.length > LABEL_MAX_LENGTH;

  const handleSubmit = () => {
    if (!canCreate || isSubmitting) {
      return;
    }
    setValidationError(null);

    if (!label.trim()) {
      setValidationError('Name is required');
      return;
    }

    if (isLabelTooLong) {
      setValidationError(
        `Name must be ${LABEL_MAX_LENGTH} characters or fewer.`
      );
      return;
    }

    if (expiry === 'custom' && !customExpiryDate) {
      setValidationError('Please select a custom expiry date');
      return;
    }

    // Treat an empty subset as "all models" — if the user unchecks "All"
    // but selects nothing, save the key with wildcard access.
    const allowedModels =
      allModelsAllowed || selectedModels.length === 0 ? ['*'] : selectedModels;

    createApiKey({
      allowed_models: allowedModels,
      description,
      expiry: getExpiryDate(expiry, customExpiryDate),
      key_type: 'user',
      label: label.trim(),
    }).then((response) => {
      // Show the secret dialog with the full API key
      setCreatedApiKey(response.key);
    });
  };

  // Prefix API validation errors with a human-readable field name so a
  // generic message like "Length must be 0-255 characters" clearly points
  // to the offending field (e.g. "Name: Length must be 0-255 characters").
  const FIELD_LABELS: Record<string, string> = {
    description: 'Description',
    expiry: 'Expiry',
    label: 'Name',
  };
  const firstApiError = apiError?.[0];
  const apiErrorMessage = firstApiError
    ? firstApiError.field && FIELD_LABELS[firstApiError.field]
      ? `${FIELD_LABELS[firstApiError.field]}: ${firstApiError.reason}`
      : firstApiError.reason
    : undefined;

  const error = validationError || apiErrorMessage;

  return (
    <>
      <Drawer aria-label="Create API Key" onClose={handleClose} open={open}>
        <div slot="header">Create API Key</div>
        <div slot="body">
          {error && (
            <NotificationBanner
              style={{ marginBottom: '16px' }}
              text={error}
              type="error"
            />
          )}
          <Typography style={{ marginBottom: '16px' }} variant="body1">
            Create an API key to authenticate requests to Akamai Inference
            models. To control what the key can do, set its expiry and allowed
            models.
          </Typography>
          <FormField
            annotation={`${label.length}/${LABEL_MAX_LENGTH}`}
            annotationWhenError
            error={isLabelTooLong}
            labelPosition="top"
            style={{ marginBottom: '16px' }}
          >
            <FormLabel slot="label">Name</FormLabel>
            <TextField
              onChange={(e) => setLabel(String(e.detail))}
              placeholder=""
              value={label}
            />
            <FormError slot="error">
              Name cannot exceed {LABEL_MAX_LENGTH} characters.
            </FormError>
          </FormField>

          <FormField labelPosition="top" style={{ marginBottom: '16px' }}>
            <FormLabel slot="label">Description</FormLabel>
            <TextArea
              onChange={(e) => setDescription(String(e.detail))}
              placeholder="Enter a description for this API key"
              rows={2}
              value={description}
            />
          </FormField>

          <Box sx={{ mb: 2, mt: 2 }}>
            <Typography
              sx={{ fontFamily: 'LatoWebBold, sans-serif', mb: 1 }}
              variant="body1"
            >
              Expiry
            </Typography>
            <RadioGroup
              onChange={(e) => setExpiry(e.detail.value as ExpiryOption)}
              value={expiry}
            >
              <Stack direction="column" spacing={1}>
                <Box sx={{ alignItems: 'center', display: 'flex', gap: 1 }}>
                  <RadioButton id="expiry-6months" value="6months" />
                  <label htmlFor="expiry-6months">In 6 months</label>
                </Box>
                <Box sx={{ alignItems: 'center', display: 'flex', gap: 1 }}>
                  <RadioButton id="expiry-3months" value="3months" />
                  <label htmlFor="expiry-3months">In 3 months</label>
                </Box>
                <Box sx={{ alignItems: 'center', display: 'flex', gap: 1 }}>
                  <RadioButton id="expiry-never" value="never" />
                  <label htmlFor="expiry-never">Never</label>
                </Box>
                {/* Commented for now since we don't have a great UI for picking custom expiry dates, and it's not a priority feature 
                {
                <Box sx={{ alignItems: 'center', display: 'flex', gap: 1 }}>
                  <RadioButton id="expiry-custom" value="custom" />
                  <label htmlFor="expiry-custom">Custom</label>
                </Box>
                */}
              </Stack>
            </RadioGroup>
            {expiry === 'custom' && (
              <Box sx={{ mt: 1 }}>
                <FormField labelPosition="top">
                  <FormLabel slot="label">Expiry date</FormLabel>
                  <DateField
                    format="MMM d, yyyy"
                    mode="day"
                    onChange={(e) => {
                      // DateFieldChangeDetail contains: date, value, formatted
                      const dateValue = e.detail?.value;
                      if (dateValue) {
                        setCustomExpiryDate(DateTime.fromISO(dateValue));
                      } else {
                        setCustomExpiryDate(null);
                      }
                    }}
                    value={customExpiryDate?.toISODate() ?? ''}
                  />
                </FormField>
              </Box>
            )}
          </Box>

          <Box sx={{ mb: 2, mt: 2 }}>
            <Typography
              sx={{ fontFamily: 'LatoWebBold, sans-serif', mb: 1 }}
              variant="body1"
            >
              Allowed models
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Checkbox
                checked={allModelsAllowed}
                disabled={allModelIds.length === 0}
                indeterminate={
                  !allModelsAllowed &&
                  selectedModels.length > 0 &&
                  selectedModels.length < allModelIds.length
                }
                onChange={(e) => {
                  const checked = Boolean(e.detail);
                  setAllModelsAllowed(checked);
                  if (checked) {
                    setSelectedModels([]);
                  }
                }}
              >
                All
              </Checkbox>
              {!allModelsAllowed &&
                sortedModels.map((model) => (
                  <Checkbox
                    checked={selectedModels.includes(model.id)}
                    key={model.id}
                    onChange={(e) => toggleModel(model.id, Boolean(e.detail))}
                  >
                    {model.id}
                  </Checkbox>
                ))}
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              gap: 2,
              justifyContent: 'flex-end',
              mt: 3,
            }}
          >
            <Button
              data-testid="create-api-key-cancel"
              onClick={handleClose}
              variant="secondary"
            >
              Cancel
            </Button>
            <Tooltip disabled={canCreate} tooltipText={reason}>
              <span tabIndex={!canCreate ? 0 : undefined}>
                <Button
                  data-testid="create-api-key-submit"
                  disabled={isLabelTooLong || !canCreate}
                  onClick={handleSubmit}
                  processing={isSubmitting}
                  variant="primary"
                >
                  Create API key
                </Button>
              </span>
            </Tooltip>
          </Box>
        </div>
      </Drawer>
      <SecretTokenDialog
        onClose={handleSecretDialogClose}
        open={Boolean(createdApiKey)}
        title="API Key"
        value={createdApiKey ?? ''}
      />
    </>
  );
};
