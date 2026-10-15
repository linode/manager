import { Autocomplete } from '@linode/ui';
import React from 'react';

import { useGetCustomFiltersQuery } from 'src/queries/cloudpulse/customfilters';

import { normalizeAllOptionSelection } from './CloudPulseAllOptionUtils';
import {
  getInitialDefaultSelections,
  handleCustomSelectionChange,
} from './CloudPulseCustomSelectUtils';
import { CLOUD_PULSE_TEXT_FIELD_PROPS } from './styles';

import type { FilterValueType } from '../Dashboard/CloudPulseDashboardLanding';
import type {
  CloudPulseServiceTypeFiltersOptions,
  QueryFunctionAndKey,
  QueryFunctionType,
} from '../Utils/models';
import type { AclpConfig, FilterValue } from '@linode/api-v4';

/**
 * These are the properties requires for CloudPulseCustomSelect Components
 *
 */
export interface CloudPulseCustomSelectProps {
  /**
   * When provided, a pinned "All" option (e.g. All models) is prepended to
   * the dropdown, the generic Select All row is hidden, and selection of
   * the All option is mutually exclusive with individual options.
   */
  allOption?: CloudPulseServiceTypeFiltersOptions;

  /**
   * The id field of the response returned from the API
   */
  apiResponseIdField?: string;

  /**
   * The label field of the response returned from the API
   */
  apiResponseLabelField?: string;

  /**
   * The api query key factory which contains the queries to fetch the list of filters, passed when the select type is dynamic
   */
  apiV4QueryKey?: QueryFunctionAndKey;

  /**
   * The dependent selections to be cleared on this filter update
   */
  clearDependentSelections?: string[];

  /**
   * The dashboard id where this filter is being used
   */
  dashboardId: number;

  /**
   * Last selected values from user preferences
   */
  defaultValue?: FilterValue;

  /**
   * This property says, whether or not to disable the selection component
   */
  disabled?: boolean;

  /**
   * The errorText that needs to be displayed
   */
  errorText?: string;

  /**
   * The filter function to apply to the resources
   */
  filterFn?: (resources: QueryFunctionType) => QueryFunctionType;
  /**
   * The filterKey that needs to be used
   */
  filterKey: string;
  /**
   * The type of the filter like string, number etc.,
   */
  filterType: string;

  /**
   * The callback function , that will be called on a filter change
   * @param filterKey - The filterKey of the component
   * @param value - The selected filter value
   * @param labels - Labels of the selected filter value
   */
  handleSelectionChange: (
    filterKey: string,
    value: FilterValueType,
    labels: string[],
    savePref?: boolean,
    updatedPreferenceData?: AclpConfig
  ) => void;

  /**
   * If true, multiselect is allowed, otherwise false
   */
  isMultiSelect?: boolean;

  /**
   * This property controls whether the filter is optional or not
   */
  isOptional?: boolean;

  /**
   * The label that needs to be displayed for the select component
   */
  label: string;

  /**
   * The maximum selections that the user can make incase of multiselect
   */
  maxSelections?: number;

  /**
   * The options to be listed down in the autocomplete if the select type is static
   */
  options?: CloudPulseServiceTypeFiltersOptions[];

  /**
   * The placeholder that needs to displayed
   */
  placeholder?: string;

  /**
   * The user preferences object to get the last selected values
   */
  preferences?: AclpConfig;

  /**
   * This property controls whether to save the preferences or not
   */
  savePreferences?: boolean;

  /**
   * The cloud pulse select types, it can be static or dynamic depending on the use case
   */
  type: CloudPulseSelectTypes;
}

export enum CloudPulseSelectTypes {
  dynamic,
  // eslint-disable-next-line sonarjs/future-reserved-words
  static,
}

export const CloudPulseCustomSelect = React.memo(
  (props: CloudPulseCustomSelectProps) => {
    const {
      allOption,
      apiResponseIdField,
      apiResponseLabelField,
      apiV4QueryKey,
      clearDependentSelections,
      defaultValue,
      disabled,
      filterKey,
      handleSelectionChange,
      isMultiSelect,
      label,
      maxSelections,
      options,
      placeholder,
      preferences,
      dashboardId,
      savePreferences,
      type,
      isOptional,
      filterFn,
    } = props;

    const [selectedResource, setResource] = React.useState<
      | CloudPulseServiceTypeFiltersOptions
      | CloudPulseServiceTypeFiltersOptions[]
      | undefined
    >();

    const {
      data: queriedResources,
      isError,
      isLoading,
    } = useGetCustomFiltersQuery({
      apiV4QueryKey,
      enabled: Boolean(apiV4QueryKey && !disabled),
      filter: {},
      idField: apiResponseIdField ?? 'id',
      labelField: apiResponseLabelField ?? 'label',
      filterFn,
    });

    const baseOptions = React.useMemo(
      () =>
        type === CloudPulseSelectTypes.static
          ? (options ?? [])
          : (queriedResources ?? []),
      [type, options, queriedResources]
    );

    const displayOptions = React.useMemo(() => {
      if (!allOption) {
        return baseOptions;
      }
      if (baseOptions.some(({ id }) => String(id) === String(allOption.id))) {
        return baseOptions;
      }
      return [allOption, ...baseOptions];
    }, [allOption, baseOptions]);

    const isAllSelected = React.useMemo(() => {
      if (!allOption || !isMultiSelect) {
        return false;
      }
      return (
        Array.isArray(selectedResource) &&
        selectedResource.some(({ id }) => String(id) === String(allOption.id))
      );
    }, [allOption, isMultiSelect, selectedResource]);

    const hasIndividualSelections = React.useMemo(() => {
      if (!allOption || !isMultiSelect || !Array.isArray(selectedResource)) {
        return false;
      }
      return selectedResource.some(
        ({ id }) => String(id) !== String(allOption.id)
      );
    }, [allOption, isMultiSelect, selectedResource]);

    const individualSelectedCount = React.useMemo(() => {
      if (!isMultiSelect || !Array.isArray(selectedResource)) {
        return 0;
      }
      return allOption
        ? selectedResource.filter(
            ({ id }) => String(id) !== String(allOption.id)
          ).length
        : selectedResource.length;
    }, [allOption, isMultiSelect, selectedResource]);

    const maxSelectionsReached = React.useMemo(() => {
      return (
        maxSelections !== undefined &&
        (isMultiSelect ?? false) &&
        individualSelectedCount >= maxSelections
      );
    }, [maxSelections, isMultiSelect, individualSelectedCount]);

    const getOptionDisabled = React.useCallback(
      (option: CloudPulseServiceTypeFiltersOptions) => {
        const isOptionSelected =
          Array.isArray(selectedResource) &&
          selectedResource.some(({ id }) => String(id) === String(option.id));
        if (allOption && isMultiSelect) {
          if (isAllSelected) {
            return String(option.id) !== String(allOption.id);
          }
          if (hasIndividualSelections) {
            if (String(option.id) === String(allOption.id)) {
              return true;
            }
            return maxSelectionsReached && !isOptionSelected;
          }
          return false;
        }
        if (maxSelectionsReached && !isOptionSelected) {
          return true;
        }
        return false;
      },
      [
        allOption,
        isMultiSelect,
        isAllSelected,
        hasIndividualSelections,
        maxSelectionsReached,
        selectedResource,
      ]
    );

    React.useEffect(() => {
      if (
        !selectedResource &&
        !disabled &&
        (options || queriedResources || allOption)
      ) {
        setResource(
          getInitialDefaultSelections({
            allOption,
            defaultValue,
            filterKey,
            handleSelectionChange,
            isMultiSelect: isMultiSelect ?? false,
            maxSelections,
            options: displayOptions,
            preferences,
            savePreferences: savePreferences ?? false,
            isOptional,
          })
        );
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      savePreferences,
      options,
      apiV4QueryKey,
      queriedResources,
      disabled,
      allOption,
    ]); // only execute this use efffect one time or if savePreferences or options or dataApiUrl changes

    const handleChange = (
      _: React.SyntheticEvent,
      value:
        | CloudPulseServiceTypeFiltersOptions
        | CloudPulseServiceTypeFiltersOptions[]
        | null
    ) => {
      const normalizedValue =
        allOption && isMultiSelect && Array.isArray(value)
          ? normalizeAllOptionSelection({
              allOptionId: allOption.id,
              previous: selectedResource,
              value,
            })
          : value;
      const filteredValue = handleCustomSelectionChange({
        clearSelections: clearDependentSelections ?? [],
        filterKey,
        handleSelectionChange,
        maxSelections,
        savePreferences,
        value: normalizedValue,
        dashboardId,
      });
      setResource(
        Array.isArray(filteredValue)
          ? [...filteredValue]
          : (filteredValue ?? undefined)
      );
    };

    let staticErrorText = '';
    // check for input prop errors
    if (
      (CloudPulseSelectTypes.static === type &&
        (!options || options.length === 0)) ||
      (CloudPulseSelectTypes.dynamic === type && !apiV4QueryKey)
    ) {
      staticErrorText = 'Pass either options or API query key';
    }

    const isAutoCompleteDisabled =
      disabled ||
      staticErrorText.length > 0 ||
      (!allOption &&
        (((isLoading || isError) && type === CloudPulseSelectTypes.dynamic) ||
          (!queriedResources && !(options && options.length))));

    staticErrorText =
      staticErrorText.length > 0
        ? staticErrorText
        : isError
          ? 'Error while loading from API'
          : '';

    return (
      <Autocomplete
        autoHighlight
        data-testid={`${filterKey}-select`}
        disabled={isAutoCompleteDisabled}
        disableSelectAll={
          Boolean(allOption) ||
          (maxSelections !== undefined && displayOptions.length > maxSelections)
        }
        errorText={staticErrorText}
        getOptionDisabled={getOptionDisabled}
        helperText={
          maxSelections !== undefined && isMultiSelect
            ? `Select up to ${maxSelections} ${label}`
            : undefined
        }
        isOptionEqualToValue={(option, value) => option.label === value.label}
        label={label || 'Select a Value'}
        limitTags={1}
        loading={isLoading}
        multiple={isMultiSelect}
        noMarginTop
        onChange={handleChange}
        options={displayOptions}
        placeholder={
          selectedResource &&
          (!Array.isArray(selectedResource) || selectedResource.length)
            ? ''
            : placeholder || 'Select a Value'
        }
        slotProps={{
          popper: {
            placement: 'bottom',
          },
        }}
        textFieldProps={{
          optional: isOptional,
          ...CLOUD_PULSE_TEXT_FIELD_PROPS,
        }}
        value={selectedResource ?? (isMultiSelect ? [] : null)}
      />
    );
  },
  compareProps
);

function compareProps(
  prevProps: CloudPulseCustomSelectProps,
  nextProps: CloudPulseCustomSelectProps
): boolean {
  // these properties can be extended going forward
  const keysToCompare: (keyof CloudPulseCustomSelectProps)[] = [
    'apiV4QueryKey',
    'disabled',
    'maxSelections',
  ];

  for (const key of keysToCompare) {
    if (prevProps[key] !== nextProps[key]) {
      return false;
    }
  }

  // Ignore function props in comparison
  return true;
}
