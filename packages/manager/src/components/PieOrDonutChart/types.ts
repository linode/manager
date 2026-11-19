export interface PieOrDonutChartProps {
  /**
   * Accessible label applied to the chart.
   */
  ariaLabel?: string;
  /**
   * Slices rendered in the chart and inline legend.
   */
  data: PieOrDonutChartData[];

  /**
   * Height of the chart container.
   * @default 700
   */
  height?: number;

  /**
   * Inner radius of the chart. Set to 0 to render a pie instead of a donut.
   * @default 50
   */
  innerRadius?: number;

  /**
   * Metric values shown in the table legend.
   */
  legendRows: PieOrDonutChartLegendRow[];

  /**
   * Called with the hidden rows on mount and whenever they change.
   */
  onHiddenLegendRowsChange?: (hiddenRows: PieOrDonutChartLegendData[]) => void;

  /**
   * Outer radius of the chart.
   * @default 110
   */
  outerRadius?: number;

  /**
   * Whether to render a legend below the chart.
   * @default true
   */
  showLegend?: boolean;

  /**
   * Renders the legend as a table instead of the default inline list.
   * @default false
   */
  showLegendAsTable?: boolean;

  /**
   * Unit displayed alongside values in the table legend.
   */
  unit?: string;

  /**
   * Formats numeric values in the tooltip and table legend.
   */
  valueFormatter?: (value: number) => string;

  /**
   * Width of the chart container.
   * @default '100%'
   */
  width?: number | string;
}

export interface PieOrDonutChartData {
  /**
   * Color used to render the slice.
   */
  color: string;
  /**
   * Slice name displayed in the tooltip and legend.
   */
  name: string;
  /**
   * Numeric value represented by the slice.
   */
  value: number;
}

export interface PieOrDonutChartLegendData {
  /**
   * Name of the slice to hide or show.
   */
  sliceName: string;
}

export interface PieOrDonutChartLegendRow {
  /**
   * Average metric value displayed in the table legend.
   */
  avg: number;
  /**
   * Color used for the metric's legend marker.
   */
  color: string;
  /**
   * Most recent metric value displayed in the table legend.
   */
  last: number;
  /**
   * Maximum metric value displayed in the table legend.
   */
  max: number;
  /**
   * Metric name, corresponding to a chart slice.
   */
  name: string;
}

export interface PieOrDonutChartLegendProps {
  /**
   * Slices listed in the inline legend.
   */
  data: PieOrDonutChartData[];
  /**
   * Slices currently hidden from the chart.
   */
  hiddenLegendRows?: PieOrDonutChartLegendData[];
  /**
   * Called when a legend item is clicked.
   */
  onClick?: (data: PieOrDonutChartLegendData) => void;
  /**
   * Formats numeric values displayed by the legend.
   */
  valueFormatter?: (value: number) => string;
}

export interface PieOrDonutChartTableLegendProps {
  /**
   * Slices currently hidden from the chart.
   */
  hiddenLegendRows?: PieOrDonutChartLegendData[];
  /**
   * Metric values and labels displayed in the table legend.
   */
  legendRows: PieOrDonutChartLegendRow[];
  /**
   * Called when a table legend row is clicked.
   */
  onClick?: (data: PieOrDonutChartLegendData) => void;
  /**
   * Unit displayed alongside the metric values.
   */
  unit?: string;
  /**
   * Formats numeric metric values.
   */
  valueFormatter?: (value: number) => string;
}
