import React from 'react';

import MetricsDisplay from 'src/components/LineGraph/MetricsDisplay';
import { StyledBottomLegend } from 'src/features/NodeBalancers/NodeBalancerDetail/NodeBalancerSummary/TablesPanel';

import type { BaseChartProps } from '../chartTypes';

interface BarChartLegendProps {
  activeSeries: string[];
  handleLegendClick: (dataKey: string) => void;
  isNewlegendDisableNeeded?: boolean;
  legendHeight?: string;
  legendRows: NonNullable<BaseChartProps['legendRows']>;
}

export const BarChartLegend = ({
  activeSeries,
  handleLegendClick,
  isNewlegendDisableNeeded = false,
  legendHeight,
  legendRows,
}: BarChartLegendProps) => {
  const legendRowsWithClickHandler = legendRows.map((legendRow) => ({
    ...legendRow,
    handleLegendClick: () => handleLegendClick(legendRow.legendTitle),
  }));

  return (
    <StyledBottomLegend
      legendHeight={legendHeight}
      sx={{ overscrollBehaviorY: 'none' }}
    >
      <MetricsDisplay
        hiddenRows={activeSeries}
        isNewlegendDisableNeeded={isNewlegendDisableNeeded}
        rows={legendRowsWithClickHandler}
      />
    </StyledBottomLegend>
  );
};
