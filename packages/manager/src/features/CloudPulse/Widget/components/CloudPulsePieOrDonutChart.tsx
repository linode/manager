import { roundTo } from '@akamai/compute-ui-core/formatting';
import { Box, CircleProgress, ErrorState } from '@linode/ui';
import * as React from 'react';

import { PieOrDonutChart } from 'src/components/PieOrDonutChart/PieOrDonutChart';

import { CloudPulseTotal } from './CloudPulseTotal';

import type { CloudPulseNonTimedGraphPickerProps } from './chartTypes';
import type { PieOrDonutChartLegendData } from 'src/components/PieOrDonutChart/types';

export const CloudPulsePieOrDonutChart = React.memo(
  (props: CloudPulseNonTimedGraphPickerProps) => {
    const {
      ariaLabel,
      error,
      height = 424,
      loading,
      data: slices,
      legendRows,
      showLegendAsTable = false,
      onHiddenDataPlotChanges,
      aggregateValue,
      aggregationFunction,
      valueFormatter,
      innerRadius = props.variant === 'donut' ? 75 : 0,
      outerRadius,
      unit,
      isHumanizationNeeded,
    } = props;
    const handleHiddenLegendRowsChange = React.useCallback(
      (hiddenRows: PieOrDonutChartLegendData[]) => {
        onHiddenDataPlotChanges?.(hiddenRows.map(({ sliceName }) => sliceName));
      },
      [onHiddenDataPlotChanges]
    );

    if (loading) {
      return <CircleProgress sx={{ minHeight: height }} />;
    }

    if (error) {
      return <ErrorState errorText={error} />;
    }
    return (
      <Box sx={{ p: 2 }}>
        <CloudPulseTotal
          aggregationFunction={aggregationFunction}
          isHumanizationNeeded={isHumanizationNeeded}
          value={
            aggregateValue === undefined ? undefined : roundTo(aggregateValue)
          }
        />
        <PieOrDonutChart
          ariaLabel={ariaLabel}
          data={slices}
          height={height}
          innerRadius={innerRadius}
          legendRows={legendRows}
          onHiddenLegendRowsChange={handleHiddenLegendRowsChange}
          outerRadius={outerRadius}
          showLegend
          showLegendAsTable={showLegendAsTable}
          unit={unit}
          valueFormatter={valueFormatter}
        />
      </Box>
    );
  }
);
