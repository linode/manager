import { Font, Spacing } from '@akamai/cds-tokens';
import { Box } from '@mui/material';
import * as React from 'react';

import {
  convertStringToCamelCasesWithSpaces,
  humanizeLargeData,
} from '../../Utils/utils';

import type { MetricAggregationType } from '@linode/api-v4';

interface CloudPulseTotalProps {
  /**
   * The aggregation function used to calculate the total value.
   */
  aggregationFunction?: Exclude<MetricAggregationType, 'count'>;

  /**
   * Tells whether the total value should be humanized.
   */
  isHumanizationNeeded?: boolean;

  /**
   * The total value to be displayed.
   */
  value?: number;
}

export const CloudPulseTotal = (props: CloudPulseTotalProps) => {
  const { value, aggregationFunction, isHumanizationNeeded } = props;
  if (value === undefined) {
    return null;
  }

  const aggregationFunctionLabel = aggregationFunction
    ? aggregationFunction === 'sum'
      ? 'Total'
      : convertStringToCamelCasesWithSpaces(aggregationFunction)
    : 'Total';

  return (
    <Box
      alignItems="flex-end"
      display="flex"
      flexDirection="row"
      gap={1}
      marginTop={`calc(-${Spacing.S16})`}
    >
      <p
        style={{
          font: `${Font.FontWeight.Regular} ${Font.FontSize.Xs} ${Font.FontFamily.Brand}`,
        }}
      >
        {aggregationFunctionLabel}
      </p>
      <p
        style={{
          font: `${Font.FontWeight.Bold} ${Font.FontSize.S} ${Font.FontFamily.Brand}`,
        }}
      >
        {isHumanizationNeeded ? humanizeLargeData(value) : value}
      </p>
    </Box>
  );
};
