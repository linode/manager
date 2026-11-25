import { Box, Button } from '@linode/ui';
import { useTheme } from '@mui/material';
import { useNavigate } from '@tanstack/react-router';
import { enqueueSnackbar } from 'notistack';
import React from 'react';

import { Breadcrumb } from 'src/components/Breadcrumb/Breadcrumb';
import { useFlags } from 'src/hooks/useFlags';
import {
  useAllEntitiesByAlertIdQuery,
  useEditAlertDefinition,
} from 'src/queries/cloudpulse/alerts';

import { AlertResources } from '../AlertsResources/AlertsResources';
import { entityLabelMap } from '../constants';
import { isResourcesEqual } from '../Utils/AlertResourceUtils';
import { getAlertBoxStyles } from '../Utils/utils';
import { EditSystemAlertConfirmDialog } from './EditSystemAlertConfirmDialog';
import { SystemAlertChannelListing } from './SystemAlertChannelListing';

import type { EditAlertProps } from './EditAlertDefinition';
import type { CrumbOverridesProps } from 'src/components/Breadcrumb/Crumbs';

export const EditSystemAlert = (props: EditAlertProps) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const flags = useFlags();

  const definitionLanding = '/alerts/definitions';

  const { alertDetails, serviceType } = props;
  const alertId = alertDetails.id;
  const { isPending, mutateAsync: editAlert } = useEditAlertDefinition();
  const [selectedResources, setSelectedResources] = React.useState<string[]>(
    []
  );
  const [showConfirmation, setShowConfirmation] =
    React.useState<boolean>(false);
  const initialChannelIds = React.useMemo(
    () => alertDetails.alert_channels.map(({ id }) => id),
    [alertDetails.alert_channels]
  );
  const [selectedChannelIds, setSelectedChannelIds] =
    React.useState<number[]>(initialChannelIds);
  const [hasChannelValidationError, setHasChannelValidationError] =
    React.useState(false);

  React.useEffect(() => {
    setSelectedChannelIds(initialChannelIds);
  }, [initialChannelIds]);

  const isSystemChannelRoutingEnabled =
    flags.aclpAlerting?.systemAlertCustomChannels === true &&
    (flags.aclpAlerting?.systemChannelSupportedServices?.includes(
      serviceType
    ) ??
      false);

  // Fetch entities using the new API
  const {
    data: entities,
    isLoading: isEntitiesLoading,
    isError: isEntitiesError,
  } = useAllEntitiesByAlertIdQuery(serviceType, String(alertId));

  const entityIds = React.useMemo(
    () => entities?.map((entity) => entity.id) ?? [],
    [entities]
  );

  React.useEffect(() => {
    setSelectedResources(entityIds);
  }, [entityIds]);

  const { newPathname, overrides } = React.useMemo(() => {
    const overrides: CrumbOverridesProps[] = [
      {
        label: 'Definitions',
        linkTo: definitionLanding,
        position: 1,
      },
    ];

    return { newPathname: '/Definitions/Edit', overrides };
  }, []);

  const saveResources = () => {
    editAlert({
      alertId,
      entity_ids: selectedResources,
      ...(isSystemChannelRoutingEnabled && {
        channel_ids: selectedChannelIds,
      }),
      serviceType,
    })
      .then(() => {
        setShowConfirmation(false);
        // on success land on the alert definition list page and show a success snackbar
        navigate({ to: definitionLanding });
        showSnackbar('Alert entities successfully updated.', 'success');
      })
      .catch(() => {
        setShowConfirmation(false);
        showSnackbar(
          'Error while updating the entities. Try again later.',
          'error'
        );
      });
  };

  const isSameResourcesSelected = React.useMemo(
    () => isResourcesEqual(entityIds, selectedResources),
    [entityIds, selectedResources]
  );
  const isSameChannelsSelected = React.useMemo(
    () =>
      initialChannelIds.length === selectedChannelIds.length &&
      initialChannelIds.every(
        (channelId, index) => channelId === selectedChannelIds[index]
      ),
    [initialChannelIds, selectedChannelIds]
  );
  const isSaveDisabled =
    isSameResourcesSelected &&
    (!isSystemChannelRoutingEnabled || isSameChannelsSelected);
  const handleResourcesSelection = (resourceIds: string[]) => {
    setSelectedResources(resourceIds); // keep track of the selected resources and update it on save
  };
  const handleChannelSelection = (channelIds: number[]) => {
    setSelectedChannelIds(channelIds);
    if (channelIds.length > 0) {
      setHasChannelValidationError(false);
    }
  };

  const { class: alertClass, label, service_type, type } = alertDetails;

  const entityType =
    serviceType === 'firewall'
      ? alertDetails.rule_criteria.rules[0]?.label.includes(
          entityLabelMap['nodebalancer']
        )
        ? 'nodebalancer'
        : 'linode'
      : undefined;

  return (
    <>
      <Breadcrumb crumbOverrides={overrides} pathname={newPathname} />
      <Box
        data-pendo-id="monitor-alerts-system-edit-page"
        sx={{
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={getAlertBoxStyles(theme)}>
          <AlertResources
            alertClass={alertClass}
            alertLabel={label}
            alertResourceIds={entityIds}
            alertType={type}
            entityType={entityType}
            errorText={
              isEntitiesError ? 'Error loading entities. Please try again.' : ''
            }
            handleResourcesSelection={handleResourcesSelection}
            isEntitiesError={isEntitiesError}
            isEntitiesLoading={isEntitiesLoading}
            isSelectionsNeeded
            serviceType={service_type}
          />
        </Box>
        {isSystemChannelRoutingEnabled && (
          <SystemAlertChannelListing
            channelIds={selectedChannelIds}
            errorText={
              hasChannelValidationError
                ? 'At least one notification channel is required.'
                : undefined
            }
            onChange={handleChannelSelection}
            serviceType={serviceType}
          />
        )}
        <Box alignSelf="flex-end" display="flex" gap={1} m={3} mb={0}>
          <Button
            data-testid="cancel-save-resources"
            onClick={() => {
              navigate({ to: definitionLanding });
            }}
            variant="text"
          >
            Cancel
          </Button>
          <Button
            buttonType="primary"
            data-qa-buttons="true"
            data-testid="save-resources"
            disabled={isSaveDisabled}
            onClick={() => {
              if (
                isSystemChannelRoutingEnabled &&
                selectedChannelIds.length === 0
              ) {
                setHasChannelValidationError(true);
                return;
              }
              window.scrollTo({
                behavior: 'instant',
                top: 0,
              });
              setShowConfirmation(true);
            }}
          >
            Save
          </Button>
        </Box>
        <EditSystemAlertConfirmDialog
          isApiResponsePending={isPending}
          onClose={() => setShowConfirmation((prev) => !prev)}
          onConfirm={saveResources}
          openConfirmationDialog={showConfirmation}
        />
      </Box>
    </>
  );
};

const showSnackbar = (message: string, variant: 'error' | 'success') => {
  enqueueSnackbar(message, {
    anchorOrigin: {
      horizontal: 'right',
      vertical: 'bottom', // Show snackbar at the bottom
    },
    autoHideDuration: 2000,
    variant,
  });
};
