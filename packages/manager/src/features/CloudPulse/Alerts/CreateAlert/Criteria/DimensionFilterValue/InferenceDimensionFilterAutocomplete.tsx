import { Autocomplete } from '@linode/ui';
import React from 'react';

import { useCleanupStaleValues } from './useCleanupStaleValues';
import { useInferenceFetchOptions } from './useInferenceFetchOptions';
import {
  handleValueChange,
  isMaxSelectionsReached,
  isOptionDisabled,
  resolveSelectedValues,
} from './utils';

import type { DimensionFilterAutocompleteProps } from './constants';

/**
 * Autocomplete for Inference model_id dimension.
 */
export const InferenceDimensionFilterAutocomplete = (
  props: DimensionFilterAutocompleteProps
) => {
  const {
    dimensionLabel,
    multiple,
    name,
    fieldOnChange,
    disabled,
    fieldOnBlur,
    placeholderText,
    errorText,
    entities,
    fieldValue,
    scope,
    selectedRegions,
    type,
    handleError,
    maxSelections,
  } = props;

  const { values, isLoading, isError } = useInferenceFetchOptions({
    dimensionLabel,
    entities,
    scope,
    selectedRegions,
    type,
  });

  // In Edit flow entity_ids arrive async after the alert/entities queries.
  // While scope deps are unresolved, options are legitimately empty —
  // hold cleanup + show spinner so the saved value isn't wiped.
  const isScopePending =
    (scope === 'entity' && entities === undefined) ||
    (scope === 'region' && selectedRegions == null);
  const isPending = isLoading || isScopePending;

  useCleanupStaleValues({
    options: values,
    fieldValue,
    multiple,
    onChange: fieldOnChange,
    isLoading: isPending,
    isError,
  });

  React.useEffect(() => {
    if (handleError) {
      handleError(isError);
    }
  }, [isError, handleError]);

  const maxReached = React.useMemo(() => {
    return isMaxSelectionsReached(
      multiple ?? false,
      fieldValue ?? '',
      maxSelections
    );
  }, [fieldValue, maxSelections, multiple]);

  const showHelperText = !errorText && maxSelections !== undefined && multiple;
  const disableSelectAll =
    maxSelections !== undefined && multiple
      ? values.length > maxSelections
      : false;

  return (
    <Autocomplete
      data-qa-dimension-filter={`${name}-value`}
      data-testid="value"
      disabled={disabled}
      disableSelectAll={disableSelectAll}
      errorText={
        errorText ?? (isError ? 'Failed to fetch inference models.' : undefined)
      }
      getOptionDisabled={(option) => {
        return isOptionDisabled({
          maxReached,
          value: fieldValue ?? undefined,
          multiple: multiple ?? false,
          option,
        });
      }}
      helperText={
        showHelperText ? `Select up to ${maxSelections} values` : undefined
      }
      isOptionEqualToValue={(option, value) => value.value === option.value}
      label="Value"
      limitTags={1}
      loading={!disabled && isPending && !isError}
      multiple={multiple}
      onBlur={fieldOnBlur}
      onChange={(_, selected, operation) => {
        const newValue = handleValueChange(
          selected,
          operation,
          multiple ?? false
        );
        fieldOnChange(newValue);
      }}
      options={values}
      placeholder={placeholderText}
      sx={{ flex: 1 }}
      value={resolveSelectedValues(values, fieldValue, multiple ?? false)}
    />
  );
};
