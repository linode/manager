import { useRegionsQuery } from '@linode/queries';
import {
  Checkbox,
  CircleProgress,
  Notice,
  Stack,
  Typography,
} from '@linode/ui';
import { GridLegacy, useTheme } from '@mui/material';
import React from 'react';

import EntityIcon from 'src/assets/icons/entityIcons/alertsresources.svg';
import { DebouncedSearchTextField } from 'src/components/DebouncedSearchTextField';
import { useResourcesQuery } from 'src/queries/cloudpulse/resources';

import { DelayedLoadingMessage } from '../../shared/DelayedLoadingMessage';
import { LOADING_DELAYS } from '../../Utils/constants';
import { useDelayedLoadingIndicator } from '../../Utils/useDelayedLoadingIndicator';
import { StyledPlaceholder } from '../AlertsDetail/AlertDetail';
import { MULTILINE_ERROR_SEPARATOR } from '../constants';
import { AlertListNoticeMessages } from '../Utils/AlertListNoticeMessages';
import {
  getAlertResourceFilterProps,
  getEndpointOptions,
  getFilteredResources,
  getOfflineRegionFilteredResources,
  getRegionOptions,
  getRegionsIdRegionMap,
  getSupportedRegionIds,
  scrollToElement,
} from '../Utils/AlertResourceUtils';
import { AlertSelectedInfoNotice } from '../Utils/AlertSelectedInfoNotice';
import { getFilterFn } from '../Utils/utils';
import { AlertResourcesFilterRenderer } from './AlertsResourcesFilterRenderer';
import {
  databaseTypeClassMap,
  getSearchPlaceholderText,
  serviceToFiltersMap,
} from './constants';
import { DisplayAlertResources } from './DisplayAlertResources';

import type { SelectDeselectAll } from '../constants';
import type { AlertInstance } from './DisplayAlertResources';
import type {
  AlertAdditionalFilterKey,
  AlertFilterKey,
  AlertFilterType,
} from './types';
import type {
  AlertClass,
  AlertDefinitionType,
  CloudPulseServiceType,
  Filter,
  Region,
} from '@linode/api-v4';

export interface AlertResourcesProp {
  /**
   * Class of the alert (dedicated / shared)
   */
  alertClass?: AlertClass;
  /**
   * The label of the alert to be displayed
   */
  alertLabel?: string;

  /**
   * The set of resource ids associated with the alerts, that needs to be displayed
   */
  alertResourceIds?: string[];

  /**
   * The type of the alert system | user
   */
  alertType: AlertDefinitionType;

  /**
   * The entity type for firewall filtering (linode or nodebalancer)
   */
  entityType?: 'linode' | 'nodebalancer';

  /**
   * The error text that needs to displayed incase needed
   */
  errorText?: string;

  /**
   * Callback for publishing the selected resources
   */
  handleResourcesSelection?: (resources: string[]) => void;

  /**
   * Property to control the visibility of the title
   */
  hideLabel?: boolean;

  /**
   * Whether there was an error loading entities data from the entities API
   */
  isEntitiesError?: boolean;

  /**
   * Whether the entities data is currently loading from the entities API
   */
  isEntitiesLoading?: boolean;

  /**
   * This controls whether we need to show the checkbox in case of editing the resources
   */
  isSelectionsNeeded?: boolean;

  /**
   * The maximum number of elements that can be selected
   */
  maxSelectionCount?: number;

  /**
   * The element until which we need to scroll on pagination and order change
   */
  scrollElement?: HTMLDivElement | null;

  /**
   * The service type associated with the alerts like DBaaS, Linode etc.,
   */
  serviceType?: CloudPulseServiceType;
  /**
   * Callback to set the error on API Failure
   */
  setError?: (hasError: boolean) => void;
}

export const AlertResources = React.memo((props: AlertResourcesProp) => {
  const {
    alertClass,
    alertLabel,
    alertResourceIds = [],
    alertType,
    entityType,
    errorText,
    handleResourcesSelection,
    hideLabel,
    isEntitiesError = false,
    isEntitiesLoading = false,
    isSelectionsNeeded,
    maxSelectionCount,
    scrollElement,
    serviceType,
    setError,
  } = props;

  const [searchText, setSearchText] = React.useState<string>();
  const [filteredRegions, setFilteredRegions] = React.useState<string[]>();
  const [selectedResources, setSelectedResources] =
    React.useState<string[]>(alertResourceIds);
  const [selectedOnly, setSelectedOnly] = React.useState<boolean>(false);
  const [additionalFilters, setAdditionalFilters] = React.useState<
    Partial<Record<AlertAdditionalFilterKey, AlertFilterType>>
  >({
    apiKey: undefined,
    engineType: undefined,
    endpoint: undefined,
    model: undefined,
    tags: undefined,
  });

  const {
    data: regions,
    isError: isRegionsError,
    isLoading: isRegionsLoading,
  } = useRegionsQuery();

  const theme = useTheme();

  const supportedRegionIds = React.useMemo(() => {
    return getSupportedRegionIds(regions, serviceType);
  }, [regions, serviceType]);
  const xFilterToBeApplied: Filter | undefined = React.useMemo(() => {
    if (
      serviceType === 'firewall' ||
      serviceType === 'objectstorage' ||
      serviceType === 'blockstorage' ||
      serviceType === 'inference' ||
      !supportedRegionIds?.length
    ) {
      return undefined;
    }

    const regionFilter: Filter = {
      '+or': supportedRegionIds?.map((regionId) => ({
        region: regionId,
      })),
    };

    // if service type is other than dbaas, return only region filter
    if (serviceType !== 'dbaas') {
      return regionFilter;
    }

    // Always include platform filter for 'dbaas'
    const platformFilter: Filter = { platform: 'rdbms-default' };

    // If alertType is not 'system' or alertClass is not defined, return only platform filter
    if (alertType !== 'system' || !alertClass) {
      return { ...platformFilter, '+and': [regionFilter] };
    }

    // Dynamically exclude 'dedicated' if alertClass is 'shared'
    const filteredTypes =
      alertClass === 'shared'
        ? Object.keys(databaseTypeClassMap).filter(
            (type) => type !== 'dedicated'
          )
        : [alertClass];

    // Apply type filter only for DBaaS user alerts with a valid alertClass based on above filtered types
    const typeFilter: Filter = {
      '+or': filteredTypes.map((dbType) => ({
        type: {
          '+contains': dbType,
        },
      })),
    };

    // Combine all the filters
    return { ...platformFilter, '+and': [typeFilter, regionFilter] };
  }, [alertClass, alertType, serviceType, supportedRegionIds]);

  // Get the filter function for the service type and entity type if applicable
  const filterFn = getFilterFn(serviceType, entityType);

  const {
    data: resources,
    isError: isResourcesError,
    isLoading: isResourcesLoading,
    error,
  } = useResourcesQuery(
    Boolean(
      serviceType &&
        (serviceType === 'firewall' ||
          serviceType === 'logs' ||
          serviceType === 'inference' ||
          supportedRegionIds?.length)
    ), // Enable query only if serviceType and supportedRegionIds are available, in case of firewall only serviceType is needed
    serviceType === 'inference' ? 'inference-both' : serviceType,
    {},
    xFilterToBeApplied,
    serviceType === 'firewall' && entityType ? entityType : undefined,
    filterFn
  );

  React.useEffect(() => {
    const hasError = isResourcesError || isRegionsError || isEntitiesError;
    if (setError) {
      setError(hasError);
    }
  }, [setError, isResourcesError, isRegionsError, isEntitiesError]);

  const regionFilteredResources = React.useMemo(() => {
    if (
      (serviceType === 'objectstorage' || serviceType === 'blockstorage') &&
      resources &&
      supportedRegionIds
    ) {
      return getOfflineRegionFilteredResources(resources, supportedRegionIds);
    }
    return resources;
  }, [serviceType, resources, supportedRegionIds]);

  const computedSelectedResources = React.useMemo(() => {
    if (!isSelectionsNeeded || !regionFilteredResources) {
      return alertResourceIds;
    }
    return regionFilteredResources
      .filter(({ id }) => alertResourceIds.includes(id))
      .map(({ id }) => id);
  }, [regionFilteredResources, isSelectionsNeeded, alertResourceIds]);

  React.useEffect(() => {
    setSelectedResources(computedSelectedResources);
  }, [computedSelectedResources]);

  // A map linking region IDs to their corresponding region objects, used for quick lookup when displaying data in the table.
  const regionsIdToRegionMap: Map<string, Region> = React.useMemo(() => {
    return getRegionsIdRegionMap(regions);
  }, [regions]);

  // Derived list of regions associated with the provided resource IDs, filtered based on available data.
  const regionOptions: Region[] = React.useMemo(() => {
    return getRegionOptions({
      data: regionFilteredResources,
      isAdditionOrDeletionNeeded: isSelectionsNeeded,
      regionsIdToRegionMap,
      resourceIds: alertResourceIds,
    });
  }, [
    regionFilteredResources,
    alertResourceIds,
    regionsIdToRegionMap,
    isSelectionsNeeded,
  ]);

  const endpointOptions: string[] = React.useMemo(() => {
    return getEndpointOptions(
      regionFilteredResources,
      isSelectionsNeeded,
      alertResourceIds
    );
  }, [alertResourceIds, isSelectionsNeeded, regionFilteredResources]);
  const isDataLoadingError =
    isRegionsError || isResourcesError || isEntitiesError;

  const handleSearchTextChange = (searchText: string) => {
    setSearchText(searchText);
  };

  const handleFilteredRegionsChange = (selectedRegions: string[]) => {
    setFilteredRegions(
      selectedRegions.map(
        (region) =>
          regionsIdToRegionMap.get(region)
            ? `${regionsIdToRegionMap.get(region)?.label} (${region})`
            : region // Stores filtered regions in the format `region.label (region.id)` that is displayed and filtered in the table
      )
    );
  };

  const handleFilterChange = React.useCallback(
    (value: AlertFilterType, filterKey: AlertFilterKey) => {
      setAdditionalFilters((prev) => ({ ...prev, [filterKey]: value }));
    },
    []
  );

  /**
   * Filters resources based on the provided resource IDs, search text, and filtered regions.
   */
  const filteredResources: AlertInstance[] = React.useMemo(() => {
    return getFilteredResources({
      additionalFilters,
      data: regionFilteredResources,
      filteredRegions,
      isAdditionOrDeletionNeeded: isSelectionsNeeded,
      regionsIdToRegionMap,
      resourceIds: alertResourceIds,
      searchText,
      selectedOnly,
      selectedResources,
    });
  }, [
    regionFilteredResources,
    filteredRegions,
    isSelectionsNeeded,
    regionsIdToRegionMap,
    alertResourceIds,
    searchText,
    selectedOnly,
    selectedResources,
    additionalFilters,
  ]);

  const handleSelection = React.useCallback(
    (ids: string[], isSelectionAction: boolean) => {
      setSelectedResources((prevSelected) => {
        const updatedSelection = isSelectionAction
          ? [...prevSelected, ...ids.filter((id) => !prevSelected.includes(id))]
          : prevSelected.filter((resource) => !ids.includes(resource));

        handleResourcesSelection?.(updatedSelection);
        return updatedSelection;
      });
    },
    [handleResourcesSelection]
  );

  const handleAllSelection = React.useCallback(
    (action: SelectDeselectAll) => {
      if (!regionFilteredResources) {
        return;
      }

      let currentSelections: string[] = [];

      if (action === 'Deselect All') {
        // Deselect all
        setSelectedResources([]);
      } else {
        // Select all
        currentSelections = regionFilteredResources.map(({ id }) => id);
        setSelectedResources(currentSelections);
      }

      if (handleResourcesSelection) {
        handleResourcesSelection(currentSelections); // publish the resources selected
      }
    },
    [handleResourcesSelection, regionFilteredResources]
  );

  const titleRef = React.useRef<HTMLDivElement>(null); // Reference to the component title, used for scrolling to the title when the table's page size or page number changes.
  const isNoResources =
    !isDataLoadingError && !isSelectionsNeeded && alertResourceIds.length === 0;
  const showEditInformation = isSelectionsNeeded && alertType === 'system';

  const isLoading = isRegionsLoading || isResourcesLoading || isEntitiesLoading;

  // Show loading indicator only if loading continues for more than 10 seconds
  const showLoadingIndicator = useDelayedLoadingIndicator(
    isLoading,
    LOADING_DELAYS.LARGE_DATASET
  );

  if (isNoResources) {
    return (
      <Stack gap={2}>
        {!hideLabel && (
          <Typography ref={titleRef} variant="h2">
            {alertLabel || 'Entities'}
            {/* It can be either the passed alert label or just Resources */}
          </Typography>
        )}
        <StyledPlaceholder
          icon={EntityIcon}
          subtitle="Once you assign the entities, they will show up here."
          sx={{
            h2: {
              fontSize: '16px',
            },
          }}
          title="No entities associated with this alert definition."
        />
      </Stack>
    );
  }

  const filtersToRender =
    serviceToFiltersMap[serviceType ?? ''] ?? serviceToFiltersMap[''];
  const noticeStyles: React.CSSProperties = {
    alignItems: 'center',
    borderRadius: 1,
    display: 'flex',
    flexWrap: 'nowrap',
    marginBottom: 0,
    padding: theme.spacingFunction(16),
  };
  const selectionsRemaining =
    maxSelectionCount && selectedResources
      ? Math.max(0, maxSelectionCount - selectedResources.length)
      : undefined;

  const isUnAuthorizedError =
    isResourcesError &&
    ((error instanceof Error && error.message === 'Unauthorized') ||
      (error instanceof Array &&
        error.length > 0 &&
        error[0]?.reason === 'Unauthorized'));

  return (
    <Stack gap={2}>
      {isLoading && (
        <Stack alignItems="center" gap={2}>
          <CircleProgress size="md" />
          {showLoadingIndicator && <DelayedLoadingMessage />}
        </Stack>
      )}
      {!hideLabel && (
        <Typography
          display={isLoading ? 'none' : 'block'}
          ref={titleRef}
          variant="h2"
        >
          {alertLabel || 'Entities'}
          {/* It can be either the passed alert label or just Resources */}
        </Typography>
      )}
      {showEditInformation && (
        <Typography
          display={isLoading ? 'none' : 'block'}
          ref={titleRef}
          variant="body1"
        >
          You can enable or disable this system alert for each entities you have
          access to. Select the entities listed below you want to enable the
          alert for.
        </Typography>
      )}
      <GridLegacy container display={isLoading ? 'none' : 'block'} spacing={2}>
        <GridLegacy
          columnSpacing={2}
          container
          item
          rowSpacing={3}
          sx={{
            alignItems: 'center',
          }}
          xs={12}
        >
          <GridLegacy item md={3} xs={12}>
            <DebouncedSearchTextField
              clearable
              hideLabel
              label={getSearchPlaceholderText(serviceType)}
              onSearch={handleSearchTextChange}
              placeholder={getSearchPlaceholderText(serviceType)}
              sx={{
                maxHeight: '34px',
              }}
              value={searchText || ''}
            />
          </GridLegacy>
          {/* Dynamically render service type based filters */}
          {filtersToRender.map(({ component, filterKey }, index) => (
            <GridLegacy item key={`${index}_${filterKey}`} md={4} xs={12}>
              <AlertResourcesFilterRenderer
                component={component}
                componentProps={getAlertResourceFilterProps({
                  filterKey,
                  handleFilterChange,
                  handleFilteredRegionsChange,
                  endpointOptions,
                  apiKeyOptions: Array.from(
                    new Set(
                      regionFilteredResources?.map(({ label }) => label) ?? []
                    )
                  ),
                  modelOptions: Array.from(
                    new Set(
                      regionFilteredResources?.flatMap(
                        ({ model_name }) => model_name ?? []
                      ) ?? []
                    )
                  ),
                  regionOptions,
                  tagOptions: Array.from(
                    new Set(
                      regionFilteredResources
                        ? regionFilteredResources.flatMap(
                            ({ tags }) => tags ?? []
                          )
                        : []
                    )
                  ),
                })}
              />
            </GridLegacy>
          ))}
        </GridLegacy>
        {isSelectionsNeeded && (
          <GridLegacy item md={4} xs={12}>
            <Checkbox
              data-testid="show_selected_only"
              disabled={!(selectedResources.length || selectedOnly)}
              onClick={() => setSelectedOnly(!selectedOnly)}
              sx={(theme) => ({
                svg: {
                  backgroundColor: theme.tokens.color.Neutrals.White,
                },
              })}
              sxFormLabel={{
                marginLeft: -1,
              }}
              text="Show Selected Only"
              value="Show Selected"
            />
          </GridLegacy>
        )}
        {errorText && (
          <GridLegacy item xs={12}>
            <AlertListNoticeMessages
              errorMessage={errorText}
              separator={MULTILINE_ERROR_SEPARATOR}
              style={noticeStyles}
              variant="error"
            />
          </GridLegacy>
        )}
        {isUnAuthorizedError && (
          <GridLegacy item xs={12}>
            <Notice
              text="You don't have permission to view the entities behind these metrics. Contact your account administrator to request access."
              variant="warning"
            />
          </GridLegacy>
        )}
        {maxSelectionCount !== undefined && (
          <GridLegacy item xs={12}>
            <AlertListNoticeMessages
              errorMessage={
                maxSelectionCount < selectedResources.length
                  ? `This alert has ${selectedResources.length} entities, exceeding the ${maxSelectionCount} limit. Use the API to make changes.`
                  : `You can select up to ${maxSelectionCount} entities.`
              }
              style={noticeStyles}
              variant="warning"
            />
          </GridLegacy>
        )}
        {isSelectionsNeeded &&
          !isUnAuthorizedError &&
          !isDataLoadingError &&
          regionFilteredResources &&
          regionFilteredResources.length > 0 && (
            <GridLegacy item xs={12}>
              <AlertSelectedInfoNotice
                handleSelectionChange={handleAllSelection}
                maxSelectionCount={maxSelectionCount}
                property="entities"
                selectedCount={selectedResources.length}
                totalCount={regionFilteredResources?.length ?? 0}
              />
            </GridLegacy>
          )}
        <GridLegacy item xs={12}>
          <DisplayAlertResources
            filteredResources={filteredResources}
            handleSelection={handleSelection}
            isDataLoadingError={!isUnAuthorizedError && isDataLoadingError}
            isSelectionsNeeded={isSelectionsNeeded}
            maxSelectionCount={maxSelectionCount}
            scrollToElement={() =>
              scrollToElement(titleRef.current ?? scrollElement ?? null)
            }
            selectionsRemaining={selectionsRemaining}
            serviceType={serviceType}
          />
        </GridLegacy>
      </GridLegacy>
    </Stack>
  );
});
