import { Autocomplete, Box, Chip, CloseIcon } from '@linode/ui';
import React from 'react';

import type { FilterBarOption } from './FilterBar';

const ALL_VALUE = 'all';
// Above this many selections, the chips collapse into a single "N items" chip.
const MAX_INDIVIDUAL_CHIPS = 2;

interface MultiSelectFilterProps {
  allLabel: string;
  disabled?: boolean;
  label: string;
  onChange: (selected: FilterBarOption[]) => void;
  options: FilterBarOption[];
  pluralLabel: string;
  selected: FilterBarOption[];
}

const SelectionChip = ({
  label,
  onDelete,
}: {
  label: string;
  onDelete?: (event: React.SyntheticEvent) => void;
}) => (
  <Chip
    deleteIcon={<CloseIcon />}
    label={label}
    onDelete={onDelete}
    size="small"
    sx={(theme) => {
      const isLight = theme.palette.mode === 'light';
      const textColor = isLight ? '#2f3948' : '#f1f7ff';
      return {
        '& .MuiChip-deleteIcon': {
          color: textColor,
          height: 16.8,
          width: 16.8,
        },
        backgroundColor: isLight ? '#e7eefa' : '#343d4a',
        border: 'none',
        borderRadius: '2px',
        color: textColor,
        fontSize: '0.75rem',
        height: 28,
        mr: 0.5,
      };
    }}
  />
);

/**
 * Multi-select with an "All" option. An empty selection means all items.
 */
export const MultiSelectFilter = ({
  allLabel,
  disabled,
  label,
  onChange,
  options,
  pluralLabel,
  selected,
}: MultiSelectFilterProps) => {
  const allOption = React.useMemo(
    () => ({ label: allLabel, value: ALL_VALUE }),
    [allLabel]
  );
  const isAll = selected.length === 0;

  return (
    // Prefers 354px but can shrink to 200px, so the filter bar fits narrower
    // content widths before it wraps.
    <Box sx={{ flex: '1 1 354px', maxWidth: 354, minWidth: 200 }}>
      <Autocomplete<FilterBarOption, true>
        clearIcon={<CloseIcon />}
        disabled={disabled}
        disableSelectAll
        isOptionEqualToValue={(option, value) => option.value === value.value}
        label={label}
        multiple
        noMarginTop
        onChange={(_, value, reason, details) => {
          if (reason === 'clear' || details?.option.value === ALL_VALUE) {
            onChange([]);
            return;
          }
          onChange(value.filter((option) => option.value !== ALL_VALUE));
        }}
        options={[allOption, ...options]}
        renderTags={(tags, getTagProps) => {
          if (isAll) {
            return (
              <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                {allLabel}
              </Box>
            );
          }
          if (tags.length > MAX_INDIVIDUAL_CHIPS) {
            return (
              <SelectionChip
                label={`${tags.length} ${pluralLabel}`}
                onDelete={disabled ? undefined : () => onChange([])}
              />
            );
          }
          return tags.map((option, index) => {
            const { key, onDelete } = getTagProps({ index });
            return (
              <SelectionChip
                key={key}
                label={option.label}
                onDelete={disabled ? undefined : onDelete}
              />
            );
          });
        }}
        slotProps={{
          clearIndicator: {
            'aria-label': `Clear ${pluralLabel.toLowerCase()} selection`,
            disabled: isAll,
          },
        }}
        textFieldProps={{ hideLabel: true }}
        value={isAll ? [allOption] : selected}
      />
    </Box>
  );
};
