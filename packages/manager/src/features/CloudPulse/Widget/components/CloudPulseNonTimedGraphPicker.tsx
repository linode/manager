import * as React from 'react';

import { CloudPulsePieOrDonutChart } from './CloudPulsePieOrDonutChart';

import type { CloudPulseNonTimedGraphPickerProps } from './chartTypes';

export const CloudPulseNonTimedGraphPicker = React.memo(
  (props: CloudPulseNonTimedGraphPickerProps) => {
    switch (props.variant) {
      case 'donut':
      case 'pie':
        return <CloudPulsePieOrDonutChart {...props} />;
      default:
        break;
    }

    return null;
  }
);
