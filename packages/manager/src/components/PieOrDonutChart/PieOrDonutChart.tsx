import { Alias } from '@akamai/cds-tokens';
import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { StyledBottomLegend } from 'src/features/NodeBalancers/NodeBalancerDetail/NodeBalancerSummary/TablesPanel';

import { PieOrDonutChartLegend } from './PieOrDonutChartLegend';
import { PieOrDonutChartTableLegend } from './PieOrDonutChartTableLegend';
import { PieOrDonutChartTooltip } from './PieOrDonutChartTooltip';
import {
  getActiveDataFilteredByHiddenLegendRows,
  toggleHiddenLegendRow,
} from './utils';

import type { PieOrDonutChartLegendData, PieOrDonutChartProps } from './types';

export const PieOrDonutChart = (props: PieOrDonutChartProps) => {
  const {
    ariaLabel,
    data,
    height = 700,
    innerRadius = 50,
    legendRows,
    onHiddenLegendRowsChange,
    outerRadius = 110,
    showLegend = true,
    showLegendAsTable = false,
    unit,
    valueFormatter,
    width = '100%',
  } = props;
  const [hiddenLegendRows, setHiddenLegendRows] = React.useState<
    PieOrDonutChartLegendData[]
  >([]);
  const hideLegendRowsOnClick = React.useCallback(
    (row: PieOrDonutChartLegendData) => {
      setHiddenLegendRows((prev) => toggleHiddenLegendRow(prev, row));
    },
    []
  );

  React.useEffect(() => {
    onHiddenLegendRowsChange?.(hiddenLegendRows);
  }, [hiddenLegendRows, onHiddenLegendRowsChange]);

  const activeDataFilteredByHiddenLegendRows = React.useMemo(
    () => getActiveDataFilteredByHiddenLegendRows(data, hiddenLegendRows),
    [data, hiddenLegendRows]
  );
  const hasNoDataToDisplay = activeDataFilteredByHiddenLegendRows.length === 0;
  const total = activeDataFilteredByHiddenLegendRows.reduce(
    (sum, slice) => sum + slice.value,
    0
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height,
        position: 'relative',
        width,
      }}
    >
      <div style={{ flex: '1 1 0', minHeight: 0, position: 'relative' }}>
        <ResponsiveContainer
          height="100%"
          initialDimension={{ width: 1, height: 1 }}
          minHeight={undefined}
          minWidth={undefined}
          width="100%"
        >
          <PieChart aria-label={ariaLabel}>
            <Pie
              cx="50%"
              cy="50%"
              data={activeDataFilteredByHiddenLegendRows}
              dataKey="value"
              innerRadius={innerRadius}
              isAnimationActive={false}
              nameKey="name"
              outerRadius={outerRadius}
            >
              {activeDataFilteredByHiddenLegendRows.map((slice) => (
                <Cell fill={slice.color} key={slice.name} />
              ))}
            </Pie>
            <Tooltip
              content={(props) => (
                <PieOrDonutChartTooltip
                  {...props}
                  total={total}
                  valueFormatter={valueFormatter}
                />
              )}
            />
          </PieChart>
        </ResponsiveContainer>
        {hasNoDataToDisplay && (
          <div
            style={{
              alignItems: 'center',
              color: `var(--token-alias-content-text-primary-default, ${Alias.Content.Text.Primary.Default})`,
              display: 'flex',
              inset: 0,
              justifyContent: 'center',
              pointerEvents: 'none',
              position: 'absolute',
              textAlign: 'center',
            }}
          >
            {legendRows.length > 0
              ? 'Select a legend item to show'
              : 'No data to display'}
          </div>
        )}
      </div>
      {showLegend && (
        <StyledBottomLegend
          legendHeight={showLegendAsTable ? '165px' : undefined}
          style={{
            flexShrink: 0,
            maxHeight: showLegendAsTable ? undefined : '40%',
            minWidth: 0,
            overflowX: showLegendAsTable ? 'auto' : undefined,
            overscrollBehaviorX: showLegendAsTable ? 'contain' : undefined,
            overscrollBehaviorY: showLegendAsTable ? 'none' : undefined,
            width: '100%',
          }}
        >
          {showLegendAsTable ? (
            <PieOrDonutChartTableLegend
              hiddenLegendRows={hiddenLegendRows}
              legendRows={legendRows}
              onClick={hideLegendRowsOnClick}
              unit={unit}
              valueFormatter={valueFormatter}
            />
          ) : (
            <PieOrDonutChartLegend
              data={data}
              hiddenLegendRows={hiddenLegendRows}
              onClick={hideLegendRowsOnClick}
              valueFormatter={valueFormatter}
            />
          )}
        </StyledBottomLegend>
      )}
    </div>
  );
};
