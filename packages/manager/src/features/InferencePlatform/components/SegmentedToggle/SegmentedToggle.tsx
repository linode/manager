import {
  SegmentedButton,
  SegmentedButtonGroup,
} from '@akamai/cds-components/react/SegmentedButton';
import React from 'react';

import type {
  ToggleOption,
  ToggleOptionSelectorProps,
} from 'src/components/ToggleOptionSelector';

export interface SegmentedToggleOption extends ToggleOption {
  /** Optional Pendo analytics ID rendered as `data-pendo-id` on the button. */
  pendoId?: string;
}

// Same props as ToggleOptionSelector, so call sites can switch between the two by changing the import and tag.
export const SegmentedToggle = ({
  onSelect,
  options,
  selectedValue,
}: Pick<ToggleOptionSelectorProps, 'onSelect' | 'selectedValue'> & {
  options: SegmentedToggleOption[];
}) => (
  <SegmentedButtonGroup
    onChange={(event: CustomEvent<{ value: string }>) => {
      const { value } = event.detail;
      if (value !== selectedValue) {
        onSelect(value);
      }
    }}
    size="small"
    value={selectedValue}
  >
    {options.map((option) => (
      <SegmentedButton
        data-pendo-id={option.pendoId}
        disabled={option.disabled}
        key={option.value}
        value={option.value}
      >
        {option.label}
      </SegmentedButton>
    ))}
  </SegmentedButtonGroup>
);
