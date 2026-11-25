import { Box, SelectedIcon, StyledListItem } from '@linode/ui';
import React from 'react';

import type { AutocompleteRenderOptionState } from '@mui/material/Autocomplete';

interface FilterOption {
  label: string;
  value?: string;
}

export const renderPendoFilterOption =
  (pendoIdPrefix: string) =>
  (
    props: React.HTMLAttributes<HTMLLIElement> & { key: string },
    option: FilterOption,
    state: AutocompleteRenderOptionState
  ) => {
    const { key, ...rest } = props;

    const isSelectAllOption = option.value === undefined;
    const ListItem = isSelectAllOption ? StyledListItem : 'li';

    return (
      <ListItem
        key={key}
        {...rest}
        data-pendo-id={
          isSelectAllOption ? option.label : `${pendoIdPrefix}-${option.value}`
        }
        data-qa-option
      >
        <Box sx={{ flexGrow: 1 }}>{option.label}</Box>
        <SelectedIcon visible={state.selected} />
      </ListItem>
    );
  };
