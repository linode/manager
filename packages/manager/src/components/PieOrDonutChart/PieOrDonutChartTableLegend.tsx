import React from 'react';

import MetricsDisplay from 'src/components/LineGraph/MetricsDisplay';

import type { PieOrDonutChartTableLegendProps } from './types';
import type { MetricsDisplayRow } from 'src/components/LineGraph/MetricsDisplay';

export const PieOrDonutChartTableLegend = React.memo(
  ({
    hiddenLegendRows = [],
    legendRows,
    onClick,
    unit,
    valueFormatter,
  }: PieOrDonutChartTableLegendProps) => {
    const rows: MetricsDisplayRow[] = [...legendRows]
      .sort((first, _second) =>
        first.name.toLowerCase() === 'others' ? 1 : -1
      ) // keep others at last
      .map((row) => ({
        data: {
          average: row.avg,
          last: row.last,
          length: 0,
          max: row.max,
          total: 0,
        },
        format: (value) => {
          const formattedValue = valueFormatter?.(value) ?? value;
          return unit ? `${formattedValue} ${unit}` : `${formattedValue}`;
        },
        handleLegendClick: () => onClick?.({ sliceName: row.name }),
        legendColor: row.color,
        legendTitle: row.name,
      }));

    if (rows.length === 0) {
      return null;
    }

    return (
      <MetricsDisplay
        hiddenRows={hiddenLegendRows.map(({ sliceName }) => sliceName)}
        rows={rows}
      />
    );
  }
);
