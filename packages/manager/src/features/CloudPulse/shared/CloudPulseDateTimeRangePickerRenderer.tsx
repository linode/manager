import { Calendar } from '@akamai/cds-icons/react';
import { Box, Button, DateTimeRangePicker } from '@linode/ui';
import { useTheme } from '@mui/material/styles';
import React from 'react';

import { CloudPulseDateTimeRangePicker } from './CloudPulseDateTimeRangePicker';

import type { CloudPulseDateTimeRangePickerProps } from './CloudPulseDateTimeRangePicker';

interface CloudPulseDateTimeRangePickerRendererProps
  extends CloudPulseDateTimeRangePickerProps {
  /**
   * Disables the date time range picker and shows a disabled button with the default preset value.
   */
  isDisabled?: boolean;
}

export const CloudPulseDateTimeRangePickerRenderer = React.memo(
  (props: CloudPulseDateTimeRangePickerRendererProps) => {
    const { isDisabled } = props;
    const theme = useTheme();

    if (isDisabled) {
      // render a disabled button with the default preset value when the date time range picker is disabled
      return (
        <Box alignItems="center" alignSelf="center" display="flex">
          <Button
            buttonType="secondary"
            data-testid="preset-button"
            disabled
            endIcon={
              <Calendar
                color={theme.tokens.alias.Content.Icon.Primary.Disabled}
                height={20}
                width={20}
              />
            }
          >
            {DateTimeRangePicker.PRESET_LABELS.LAST_HOUR}
          </Button>
        </Box>
      );
    }

    return <CloudPulseDateTimeRangePicker {...props} />;
  }
);
