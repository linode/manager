import {
  Button,
  Checkbox,
  Drawer,
  FormError,
  FormField,
  LoadingSpinner,
  NotificationBanner,
  TextArea,
  TextField,
  Tooltip,
} from '@akamai/cds-components/react';
import { Edit } from '@akamai/cds-icons/react';
import { useInferenceUsageQuery } from '@linode/queries';
import { Box, Typography } from '@linode/ui';
import { useEffect, useMemo, useState } from 'react';
import * as React from 'react';

import { DateTimeDisplay } from 'src/components/DateTimeDisplay';

import { useInferenceApiKeyEntityPermissions } from '../hooks/useInferenceApiKeyPermissions';
import { useInferencePlatform } from '../InferencePlatformContext';
import { KeyTypeBadge } from './KeyTypeBadge';
import { StatusBadge } from './StatusBadge';
import { UsageSparkline } from './UsageSparkline';

import type { ApiKey } from '@linode/api-v4';

const LABEL_MAX_LENGTH = 255;

interface ApiKeyDetailsDrawerProps {
  apiKey: ApiKey | null;
  onClose: () => void;
  onSave?: (
    keyId: number,
    updates: {
      allowedModels: string[];
      description: string;
      label: string;
    }
  ) => Promise<void>;
  open: boolean;
}

const DetailRow = ({
  children,
  disabled,
  editable,
  isEditing,
  label,
  onEditClick,
  reason,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  editable?: boolean;
  isEditing?: boolean;
  label: string;
  onEditClick?: () => void;
  reason?: string;
}) => (
  <Box sx={{ mb: 3 }}>
    <Box alignItems="center" display="flex" gap={0.5} sx={{ mb: 0.5 }}>
      <Typography sx={(theme) => ({ font: theme.font.bold })} variant="body1">
        {label}
      </Typography>
      {editable && !isEditing && (
        <Tooltip disabled={!disabled || !reason} tooltipText={reason}>
          <Box component="span" tabIndex={disabled ? 0 : undefined}>
            <Button
              aria-label={`Edit ${label}`}
              disabled={disabled}
              onClick={onEditClick}
              variant="icon"
            >
              <Edit height={16} width={16} />
            </Button>
          </Box>
        </Tooltip>
      )}
    </Box>
    <Box>{children}</Box>
  </Box>
);

export const ApiKeyDetailsDrawer = ({
  apiKey,
  onClose,
  onSave,
  open,
}: ApiKeyDetailsDrawerProps) => {
  const permissions = useInferenceApiKeyEntityPermissions(apiKey?.id, open);
  const canView = permissions.can('view_inference_api_key');
  const canUpdate = permissions.can('update_inference_api_key');
  useEffect(() => {
    if (open && apiKey && !canView) {
      onClose();
    }
  }, [apiKey, canView, onClose, open]);

  const { models } = useInferencePlatform();
  const sortedModels = useMemo(
    () => [...models].sort((a, b) => a.id.localeCompare(b.id)),
    [models]
  );
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [allModelsAllowed, setAllModelsAllowed] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<null | string>(null);

  // Editable fields for user keys
  const [editLabel, setEditLabel] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Edit mode states
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);

  // Fetch usage data for this specific API key
  const { data: usageData, isLoading: isUsageLoading } = useInferenceUsageQuery(
    {
      api_key_id: apiKey?.id,
      granularity: 'hour',
      group_by: 'api-key',
      include_breakdown: false,
      include_time_series: true,
    },
    open && apiKey !== null && canView
  );

  // Transform usage data to sparkline format (hourly totals for last 24h)
  // Always returns 24 data points, padding with zeros for missing hours
  const usageSparklineData = useMemo(() => {
    // Generate 24 hourly buckets for the last 24 hours
    const now = new Date();
    const buckets: number[] = new Array(24).fill(0);

    if (!usageData?.time_series || usageData.time_series.length === 0) {
      return buckets; // Return 24 zeros if no data
    }

    // New-format responses (summary.resource_metric set) omit total_tokens
    // and report the metric total in `total` instead. Mirror the Usage
    // chart transformers' fallback logic so real usage isn't shown as zero.
    const useResourceMetrics =
      usageData.summary?.resource_metric !== null &&
      usageData.summary?.resource_metric !== undefined;

    // Map data to the correct hour slots, summing tokens for same-bucket entries
    for (const entry of usageData.time_series) {
      const hoursAgo = Math.floor(
        (now.getTime() - new Date(entry.bucket).getTime()) / (1000 * 60 * 60)
      );
      const index = 23 - hoursAgo;
      if (index >= 0 && index < 24) {
        buckets[index] += useResourceMetrics
          ? (entry.total ?? 0)
          : (entry.total_tokens ?? 0);
      }
    }

    return buckets;
  }, [usageData?.time_series, usageData?.summary?.resource_metric]);

  // Memoize model IDs to prevent unnecessary re-renders
  const allModelIds = useMemo(() => models.map((model) => model.id), [models]);

  const isUserKey = apiKey?.key_type === 'user';
  const isDisabled =
    apiKey?.status === 'expired' || apiKey?.status === 'revoked';
  const isEditable = isUserKey && !isDisabled && canUpdate;

  // Models are editable when the key is a user key that is not disabled and
  // the user has opted out of "All" (i.e. wants to pick a specific subset).
  // Playground keys are read-only.
  const areModelsEditable = isEditable && !allModelsAllowed;

  // Reset selected models and editable fields when the drawer opens with a new key
  useEffect(() => {
    if (apiKey && open) {
      // Reset editable fields
      setEditLabel(apiKey.label);
      setEditDescription(apiKey.description || '');

      // Reset edit modes
      setIsEditingLabel(false);
      setIsEditingDescription(false);

      // Set selected models based on allowed_models
      if (allModelIds.length > 0) {
        // If allowed_models is empty or ['*'], it means all models are allowed
        if (
          apiKey.allowed_models.length === 0 ||
          (apiKey.allowed_models.length === 1 &&
            apiKey.allowed_models[0] === '*')
        ) {
          setAllModelsAllowed(true);
          setSelectedModels([]);
        } else {
          setAllModelsAllowed(false);
          setSelectedModels(apiKey.allowed_models);
        }
      }
      setHasChanges(false);
      setSaveError(null);
      setIsSaving(false);
    }
  }, [apiKey, open, allModelIds]);

  const handleModelToggle = (model: string, checked: boolean) => {
    if (!isEditable) return;
    const newModels = checked
      ? [...selectedModels, model]
      : selectedModels.filter((m) => m !== model);
    setSelectedModels(newModels);
    setHasChanges(true);
  };

  // Check if all models are selected
  const areAllModelsSelected =
    allModelIds.length > 0 && selectedModels.length === allModelIds.length;

  const handleSave = async () => {
    if (!isEditable || isSaving) {
      return;
    }
    if (!apiKey || !onSave) {
      onClose();
      return;
    }

    if (editLabel.length > LABEL_MAX_LENGTH) {
      setSaveError(`Name must be ${LABEL_MAX_LENGTH} characters or fewer.`);
      return;
    }

    // If "All" is checked, send ['*'] to indicate all models.
    const modelsToSave =
      allModelsAllowed || areAllModelsSelected ? ['*'] : selectedModels;

    setIsSaving(true);
    setSaveError(null);

    try {
      await onSave(apiKey.id, {
        allowedModels: modelsToSave,
        description: editDescription,
        label: editLabel,
      });
      onClose();
    } catch (err) {
      const apiErrors = err as Array<{ field?: string; reason: string }>;
      const firstError = Array.isArray(apiErrors) ? apiErrors[0] : undefined;
      // Prefix the API validation error with the human-readable field name
      // so a generic message like "Length must be 1-255 characters" clearly
      // points to the offending field (e.g. "Name: Length must be ...").
      const fieldLabels: Record<string, string> = {
        description: 'Description',
        expiry: 'Expiry',
        label: 'Name',
      };
      let message = 'Failed to save changes. Please try again.';
      if (firstError?.reason) {
        const label =
          firstError.field && fieldLabels[firstError.field]
            ? `${fieldLabels[firstError.field]}: `
            : '';
        message = `${label}${firstError.reason}`;
      }
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  if (!apiKey || !canView) {
    return null;
  }

  return (
    <Drawer aria-label={apiKey.label} onClose={onClose} open={open}>
      <div slot="header">{apiKey.label}</div>
      <div slot="body">
        {saveError && (
          <NotificationBanner
            style={{ marginBottom: '16px' }}
            text={saveError}
            type="error"
          />
        )}
        <DetailRow
          disabled={!canUpdate}
          editable={isUserKey && !isDisabled}
          isEditing={isEditingLabel}
          label="Name"
          onEditClick={() => {
            if (isEditable) setIsEditingLabel(true);
          }}
          reason={permissions.reason}
        >
          <Box alignItems="center" display="flex" gap={1}>
            {isEditingLabel ? (
              <Box sx={{ flex: 1 }}>
                <FormField
                  annotation={`${editLabel.length}/${LABEL_MAX_LENGTH}`}
                  annotationWhenError
                  error={editLabel.length > LABEL_MAX_LENGTH}
                  labelPosition="top"
                >
                  <TextField
                    disabled={!isEditable}
                    onChange={(e) => {
                      if (!isEditable) return;
                      setEditLabel(String(e.detail));
                      setHasChanges(true);
                    }}
                    value={editLabel}
                  />
                  <FormError slot="error">
                    Name cannot exceed {LABEL_MAX_LENGTH} characters.
                  </FormError>
                </FormField>
              </Box>
            ) : (
              <Typography>{apiKey.label}</Typography>
            )}
            {apiKey.key_type === 'playground' && (
              <KeyTypeBadge keyType={apiKey.key_type} />
            )}
          </Box>
        </DetailRow>

        <DetailRow label="ID">
          <Typography>{apiKey.id}</Typography>
        </DetailRow>

        <DetailRow
          disabled={!canUpdate}
          editable={isUserKey && !isDisabled}
          isEditing={isEditingDescription}
          label="Description"
          onEditClick={() => {
            if (isEditable) setIsEditingDescription(true);
          }}
          reason={permissions.reason}
        >
          {isEditingDescription ? (
            <TextArea
              disabled={!isEditable}
              onChange={(e) => {
                if (!isEditable) return;
                setEditDescription(String(e.detail));
                setHasChanges(true);
              }}
              rows={2}
              style={{ width: '100%' }}
              value={editDescription}
            />
          ) : (
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>
              {apiKey.description || 'No description'}
            </Typography>
          )}
        </DetailRow>

        <DetailRow label="Usage 24h">
          {isUsageLoading ? (
            <Box alignItems="center" display="flex" height={40}>
              <LoadingSpinner size="small" />
            </Box>
          ) : (
            <UsageSparkline data={usageSparklineData} width={300} />
          )}
        </DetailRow>

        <DetailRow label="Key Prefix">
          <Typography>{apiKey.key_prefix}...</Typography>
        </DetailRow>

        <DetailRow label="Status">
          <StatusBadge status={apiKey.status} />
        </DetailRow>

        <DetailRow label="Created">
          <DateTimeDisplay displayTime value={apiKey.created} />
        </DetailRow>

        <DetailRow label="Updated">
          <DateTimeDisplay displayTime value={apiKey.updated} />
        </DetailRow>

        <DetailRow label="Allowed models">
          <Tooltip disabled={canUpdate} tooltipText={permissions.reason}>
            <div
              aria-label="Allowed models"
              tabIndex={!canUpdate ? 0 : undefined}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Checkbox
                  checked={allModelsAllowed}
                  disabled={!isEditable || allModelIds.length === 0}
                  indeterminate={
                    !allModelsAllowed &&
                    selectedModels.length > 0 &&
                    selectedModels.length < allModelIds.length
                  }
                  onChange={(e) => {
                    if (!isEditable) return;
                    const checked = Boolean(e.detail);
                    setAllModelsAllowed(checked);
                    if (checked) {
                      setSelectedModels([]);
                    }
                    setHasChanges(true);
                  }}
                >
                  All
                </Checkbox>
                {!allModelsAllowed &&
                  sortedModels.map((model) => (
                    <Checkbox
                      checked={selectedModels.includes(model.id)}
                      disabled={!areModelsEditable}
                      key={model.id}
                      onChange={() =>
                        handleModelToggle(
                          model.id,
                          !selectedModels.includes(model.id)
                        )
                      }
                    >
                      {model.id}
                    </Checkbox>
                  ))}
              </Box>
            </div>
          </Tooltip>
        </DetailRow>

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 2,
            mt: 3,
          }}
        >
          <Button
            disabled={isSaving}
            onClick={handleCancel}
            variant="secondary"
          >
            {hasChanges ? 'Cancel' : 'Close'}
          </Button>
          {hasChanges && (
            <Tooltip disabled={canUpdate} tooltipText={permissions.reason}>
              <span tabIndex={!canUpdate ? 0 : undefined}>
                <Button
                  disabled={
                    !isEditable ||
                    isSaving ||
                    editLabel.length > LABEL_MAX_LENGTH
                  }
                  onClick={handleSave}
                  processing={isSaving}
                  variant="primary"
                >
                  Save Changes
                </Button>
              </span>
            </Tooltip>
          )}
        </Box>
      </div>
    </Drawer>
  );
};
