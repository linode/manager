import {
  SegmentedButton,
  SegmentedButtonGroup,
} from '@akamai/cds-components/react/SegmentedButton';
import React from 'react';

import type { ToggleOptionSelectorProps } from 'src/components/ToggleOptionSelector';

// Same props as ToggleOptionSelector, so call sites can switch between the two by changing the import and tag.
export const SegmentedToggle = ({
  onSelect,
  options,
  selectedValue,
}: Pick<
  ToggleOptionSelectorProps,
  'onSelect' | 'options' | 'selectedValue'
>) => (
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
        disabled={option.disabled}
        key={option.value}
        value={option.value}
      >
        {option.label}
      </SegmentedButton>
    ))}
  </SegmentedButtonGroup>
);
