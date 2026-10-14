import { Autocomplete, SelectedIcon, StyledListItem } from '@linode/ui';
import { Box } from '@mui/material';
import React from 'react';

import { useFlags } from 'src/hooks/useFlags';
import { useResourcesQuery } from 'src/queries/cloudpulse/resources';

import {
  ALL_API_KEYS_OPTION,
  CLUSTERS_TOOLTIP_TEXT,
  RESOURCE_FILTER_MAP,
  VIRTUALIZATION_CONFIG,
} from '../Utils/constants';
import { filterUsingDependentFilters } from '../Utils/FilterBuilder';
import { deepEqual, formatObjectStorageUrl } from '../Utils/utils';
import { normalizeAllOptionSelection } from './CloudPulseAllOptionUtils';
import { CLOUD_PULSE_TEXT_FIELD_PROPS } from './styles';
import { VirtualizedListbox } from './VirtualizedListBox';

import type { CloudPulseMetricsFilter } from '../Dashboard/CloudPulseDashboardLanding';
import type { QueryFunctionType } from '../Utils/models';
import type { AssociatedEntityType } from './types';
import type { CloudPulseServiceType, FilterValue } from '@linode/api-v4';

export interface CloudPulseResources {
  clusterSize?: number;
  endpoint?: string;
  engineType?: string;
  entities?: Record<string, string>;
  id: string;
  label: string;
  model_id?: string[];
  model_name?: string[];
  region?: string;
  tags?: string[];
  volumeLinodeId?: string;
  volumeLinodeLabel?: null | string;
}

export interface CloudPulseResourcesSelectProps {
  /**
   * The associated entity type for the dashboard
   */
  associatedEntityType?: AssociatedEntityType;
  defaultValue?: Partial<FilterValue>;
  disabled?: boolean;
  /**
   * The filter function to apply to the resources
   */
  filterFn?: (resources: QueryFunctionType) => QueryFunctionType;
  handleResourcesSelection: (
    resources: CloudPulseResources[],
    savePref?: boolean
  ) => void;
  label: string;
  placeholder?: string;
  region?: string;
  resourceType: CloudPulseServiceType | undefined;
  savePreferences?: boolean;
  tags?: string[];
  xFilter?: CloudPulseMetricsFilter;
}

export const CloudPulseResourcesSelect = React.memo(
  (props: CloudPulseResourcesSelectProps) => {
    const {
      defaultValue,
      disabled,
      handleResourcesSelection,
      label,
      placeholder,
      region,
      resourceType,
      savePreferences,
      xFilter,
      associatedEntityType,
      filterFn,
    } = props;

    const flags = useFlags();
    const tooltipText =
      resourceType === 'lke' ? CLUSTERS_TOOLTIP_TEXT : undefined;

    const isInferenceApiKeys = resourceType === 'inference';

    const allApiKeysOption = React.useMemo<CloudPulseResources>(
      () => ({ ...ALL_API_KEYS_OPTION }),
      []
    );

    const {
      data: resources,
      isError,
      isLoading,
    } = useResourcesQuery(
      disabled !== undefined ? !disabled : Boolean(region && resourceType),
      resourceType,
      {},

      RESOURCE_FILTER_MAP[resourceType ?? ''] ?? {},
      associatedEntityType, // This is based on the filter configuration, used to keep associated entity id to label mapping for the supported entity type
      filterFn
    );

    const [selectedResources, setSelectedResources] =
      React.useState<CloudPulseResources[]>();

    /**
     * This is used to track the open state of the autocomplete and useRef optimizes the re-renders that this component goes through and it is used for below
     * When the autocomplete is already closed, we should publish the resources on clear action and deselect action as well since onclose will not be triggered at that time
     * When the autocomplete is open, we should publish any resources on clear action until the autocomplete is close
     */
    const isAutocompleteOpen = React.useRef(false); // Ref to track the open state of Autocomplete

    const getResourcesList = React.useMemo<CloudPulseResources[]>(() => {
      const filteredResources =
        filterUsingDependentFilters(resources, xFilter) ?? [];
      const mappedResources =
        resourceType !== 'objectstorage'
          ? filteredResources
          : filteredResources.map((resource: CloudPulseResources) => {
              if (resource.label) {
                return {
                  ...resource,
                  label: formatObjectStorageUrl(resource.label),
                };
              }
              return resource;
            });
      if (!isInferenceApiKeys) {
        return mappedResources;
      }
      if (mappedResources.some(({ id }) => id === ALL_API_KEYS_OPTION.id)) {
        return mappedResources;
      }
      return [allApiKeysOption, ...mappedResources];
    }, [
      resourceType,
      resources,
      xFilter,
      isInferenceApiKeys,
      allApiKeysOption,
    ]);

    // Maximum resource selection limit is fetched from launchdarkly
    const maxResourceSelectionLimit = React.useMemo(() => {
      const obj = flags.aclpResourceTypeMap?.find(
        (item) => item.serviceType === resourceType
      );
      return obj?.maxResourceSelections ?? 10;
    }, [resourceType, flags.aclpResourceTypeMap]);

    const isAllApiKeysSelected = React.useMemo(() => {
      if (!isInferenceApiKeys) {
        return false;
      }
      return (
        selectedResources?.some(({ id }) => id === ALL_API_KEYS_OPTION.id) ??
        false
      );
    }, [isInferenceApiKeys, selectedResources]);

    const hasIndividualApiKeySelections = React.useMemo(() => {
      if (!isInferenceApiKeys) {
        return false;
      }
      return (
        selectedResources?.some(({ id }) => id !== ALL_API_KEYS_OPTION.id) ??
        false
      );
    }, [isInferenceApiKeys, selectedResources]);

    const getOptionDisabled = React.useCallback(
      (option: CloudPulseResources) => {
        if (isAllApiKeysSelected) {
          return option.id !== ALL_API_KEYS_OPTION.id;
        }
        if (hasIndividualApiKeySelections) {
          return option.id === ALL_API_KEYS_OPTION.id;
        }
        return false;
      },
      [isAllApiKeysSelected, hasIndividualApiKeySelections]
    );

    const resourcesLimitReached = React.useMemo(() => {
      return getResourcesList.length > maxResourceSelectionLimit;
    }, [getResourcesList.length, maxResourceSelectionLimit]);

    // Once the data is loaded, set the state variable with value stored in preferences
    React.useEffect(() => {
      if (disabled && !selectedResources) {
        return;
      }
      // To save default values, go through side effects if disabled is false
      if (
        resources &&
        (savePreferences || resourceType === 'inference') &&
        !selectedResources
      ) {
        const hasDefaultResources =
          savePreferences && defaultValue !== undefined;
        const defaultResources =
          defaultValue && Array.isArray(defaultValue)
            ? defaultValue.map((resource) => String(resource))
            : [];
        // A saved preference including All API Keys normalizes to All-only
        // without iterating the full list; with no saved preference for
        // inference, default to All-only.
        if (
          hasDefaultResources &&
          defaultResources.includes(ALL_API_KEYS_OPTION.id)
        ) {
          const all = getResourcesList.find(
            (resource) => resource.id === ALL_API_KEYS_OPTION.id
          );
          const resource = all ? [all] : [];
          handleResourcesSelection(resource);
          setSelectedResources(resource);
          return;
        }
        const resource = getResourcesList.filter((resource) => {
          if (hasDefaultResources) {
            return defaultResources.includes(String(resource.id));
          }
          return resourceType === 'inference'
            ? resource.id === ALL_API_KEYS_OPTION.id
            : false;
        });

        handleResourcesSelection(resource);
        setSelectedResources(resource);
      } else {
        // Any change in the parent (model) filter or the disabled state
        // returns the API key selection to a clean (empty) state.
        if (selectedResources) {
          setSelectedResources([]);
        }
        handleResourcesSelection([]);
      }

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resources, region, xFilter, resourceType]);

    // Wrapper component to connect VirtualizedListbox with MUI Autocomplete
    const ListboxWrapper = React.useMemo(() => {
      if (getResourcesList.length <= VIRTUALIZATION_CONFIG.THRESHOLD) {
        return undefined;
      }
      return React.forwardRef<
        HTMLDivElement,
        React.HTMLAttributes<HTMLElement>
      >((props, ref) => {
        // Extract children and forward to VirtualizedListbox
        const { children, ...otherProps } = props;
        return (
          <div ref={ref} {...otherProps}>
            <VirtualizedListbox>{children}</VirtualizedListbox>
          </div>
        );
      });
    }, [getResourcesList.length]);

    return (
      <Autocomplete
        autoHighlight
        clearOnBlur
        data-pendo-id={label || 'Resources'} // Adding data-pendo-id for better tracking in Pendo analytics, using the label prop to create a unique identifier for the select element.
        data-testid="resource-select"
        disabled={disabled}
        disableSelectAll={resourcesLimitReached || isInferenceApiKeys} // The generic Select All option is replaced by the pinned All API Keys option for inference, and hidden when the resource count exceeds the selection limit
        errorText={isError ? `Failed to fetch ${label || 'Resources'}.` : ''}
        getOptionDisabled={(option) => {
          if (!isInferenceApiKeys) {
            return false;
          }
          return getOptionDisabled(option);
        }}
        helperText={
          !isError ? `Select up to ${maxResourceSelectionLimit} ${label}` : ''
        }
        isOptionEqualToValue={(option, value) => option.id === value.id}
        label={label || 'Resources'}
        limitTags={1}
        loading={isLoading}
        multiple
        noMarginTop
        onChange={(e, resourceSelections) => {
          const normalizedSelections = isInferenceApiKeys
            ? normalizeAllOptionSelection({
                allOptionId: ALL_API_KEYS_OPTION.id,
                previous: selectedResources,
                value: resourceSelections,
              })
            : resourceSelections;
          setSelectedResources(normalizedSelections);

          if (!isAutocompleteOpen.current) {
            handleResourcesSelection(normalizedSelections, savePreferences);
          }
        }}
        onClose={() => {
          isAutocompleteOpen.current = false;
          handleResourcesSelection(selectedResources ?? [], savePreferences);
        }}
        onOpen={() => {
          isAutocompleteOpen.current = true;
        }}
        options={getResourcesList}
        placeholder={
          selectedResources?.length ? '' : placeholder || 'Select Resources'
        }
        renderOption={(props, option) => {
          // After selecting resources up to the max resource selection limit, rest of the unselected options will be disabled if there are any
          const { key, ...rest } = props;
          const isResourceSelected = selectedResources?.some(
            (item) => item.label === option.label
          );

          const isSelectAllORDeslectAllOption =
            option.label === 'Select All ' || option.label === 'Deselect All ';

          const isMaxSelectionsReached =
            selectedResources &&
            selectedResources.length >= maxResourceSelectionLimit &&
            !isResourceSelected &&
            !isSelectAllORDeslectAllOption;

          const isAllOptionDisabled =
            isInferenceApiKeys && getOptionDisabled(option);

          const ListItem = isSelectAllORDeslectAllOption
            ? StyledListItem
            : 'li';

          return (
            <ListItem
              {...rest}
              aria-disabled={isMaxSelectionsReached || isAllOptionDisabled}
              data-pendo-id={option.label} // Adding data-pendo-id for better tracking in Pendo analytics, using the option label as the identifier for the option element.
              data-qa-option
              key={key}
            >
              <>
                <Box sx={{ flexGrow: 1 }}>{option.label}</Box>
                <SelectedIcon visible={isResourceSelected || false} />
              </>
            </ListItem>
          );
        }}
        slotProps={{
          listbox: {
            component: ListboxWrapper,
            sx:
              getResourcesList.length > VIRTUALIZATION_CONFIG.THRESHOLD
                ? { maxHeight: VIRTUALIZATION_CONFIG.MAX_VISIBLE_HEIGHT } // This is to set the max height of the listbox when virtualization is enabled, it will show a scrollbar if the number of options exceed the max visible height
                : {},
          },
        }}
        textFieldProps={{
          ...CLOUD_PULSE_TEXT_FIELD_PROPS,
          labelTooltipText: tooltipText,
        }}
        value={selectedResources ?? []}
      />
    );
  },
  compareProps
);

function compareProps(
  prevProps: CloudPulseResourcesSelectProps,
  nextProps: CloudPulseResourcesSelectProps
): boolean {
  // these properties can be extended going forward
  const keysToCompare: (keyof CloudPulseResourcesSelectProps)[] = [
    'disabled',
    'region',
    'resourceType',
  ];

  for (const key of keysToCompare) {
    if (prevProps[key] !== nextProps[key]) {
      return false;
    }
  }
  if (!deepEqual(prevProps.xFilter, nextProps.xFilter)) {
    return false;
  }

  // Ignore function props in comparison
  return true;
}
