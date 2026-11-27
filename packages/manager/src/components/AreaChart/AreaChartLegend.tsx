import React from 'react';

import MetricsDisplay from 'src/components/LineGraph/MetricsDisplay';
import { StyledBottomLegend } from 'src/features/NodeBalancers/NodeBalancerDetail/NodeBalancerSummary/TablesPanel';

import type { BaseChartProps } from '../chartTypes';

interface AreaChartLegendProps {
  /**
   * Names of series currently hidden from the chart.
   */
  activeSeries: string[];
  /**
   * Toggles visibility of the selected series.
   */
  handleLegendClick: (dataKey: string) => void;
  /**
   * Whether hidden series use the updated legend appearance.
   */
  isNewlegendDisableNeeded?: boolean;
  /**
   * Height of the scrollable legend container.
   */
  legendHeight?: string;
  /**
   * Metric statistics, labels, and colors displayed in the legend.
   */
  legendRows: NonNullable<BaseChartProps['legendRows']>;
}

export const AreaChartLegend = ({
  activeSeries,
  handleLegendClick,
  isNewlegendDisableNeeded = false,
  legendHeight,
  legendRows,
}: AreaChartLegendProps) => {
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
