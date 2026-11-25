import * as React from 'react';

import { CloudPulseGraphPicker } from './components/CloudPulseGraphPicker';
import { CloudPulseNonTimedGraphPicker } from './components/CloudPulseNonTimedGraphPicker';

import type {
  CloudPulseGraphPickerProps,
  CloudPulseNonTimedGraphPickerProps,
} from './components/chartTypes';
import type { WidgetChartData } from './useCloudPulseWidgetChartData';
import type { Widgets } from '@linode/api-v4';

export interface CloudPulseGraphPickerRendererProps
  extends Pick<
      CloudPulseGraphPickerProps,
      'isHumanizationNeeded' | 'onZoomChange' | 'timezone' | 'xAxis'
    >,
    Pick<
      CloudPulseNonTimedGraphPickerProps,
      | 'aggregateValue'
      | 'aggregationFunction'
      | 'error'
      | 'height'
      | 'loading'
      | 'onHiddenDataPlotChanges'
    > {
  /**
   * The aria-label for the chart, used for accessibility.
   */
  ariaLabel?: string;
  /**
   * The chart data to be displayed in the widget.
   */
  chartData: WidgetChartData;

  /**
   * The variant of the non-timed chart, either 'donut' or 'pie'.
   */
  nonTimeChartVariant?: 'donut' | 'pie';
  /**
   * Renders the legend as a Max/Avg/Last table instead of the inline legend.
   */
  showLegendAsTable: boolean;
  /**
   * The widget object containing its chart type and label.
   */
  widget: Pick<Widgets, 'chart_type' | 'label'>;
  /**
   * The widget's base unit, used to append `/s` to rate units on timed charts.
   */
  widgetUnit: string;

  /**
   * Resets the zoom on timed charts whenever this key changes.
   */
  zoomResetKey: string;
}

/**
 * Renders the timed (line/area/bar) or non-timed (pie) chart for a widget.
 */
export const CloudPulseGraphPickerRenderer = React.memo(
  ({
    ariaLabel,
    chartData,
    isHumanizationNeeded,
    onZoomChange,
    showLegendAsTable,
    timezone,
    widget,
    widgetUnit,
    xAxis,
    zoomResetKey,
    nonTimeChartVariant,
    ...commonProps
  }: CloudPulseGraphPickerRendererProps) => {
    if (!chartData.isTimed) {
      return (
        <CloudPulseNonTimedGraphPicker
          {...commonProps}
          ariaLabel={ariaLabel ?? widget.label}
          data={chartData.data}
          isHumanizationNeeded={isHumanizationNeeded}
          legendRows={chartData.legendRows}
          showLegendAsTable={showLegendAsTable}
          unit={chartData.unit}
          valueFormatter={chartData.valueFormatter}
          variant={nonTimeChartVariant ?? 'donut'}
          widgetLabel={widget.label}
        />
      );
    }

    return (
      <CloudPulseGraphPicker
        {...commonProps}
        areas={chartData.areas}
        ariaLabel={ariaLabel ?? ''}
        data={chartData.data}
        dotRadius={1.5}
        isHumanizationNeeded={isHumanizationNeeded}
        legendRows={showLegendAsTable ? chartData.legendRows : undefined}
        onZoomChange={onZoomChange}
        showDot
        showLegend={chartData.data.length !== 0}
        timezone={timezone}
        unit={`${chartData.unit}${widgetUnit.endsWith('ps') ? '/s' : ''}`}
        variant={widget.chart_type !== 'kpi' ? widget.chart_type : 'line'}
        widgetLabel={widget.label}
        xAxis={xAxis}
        zoomResetKey={zoomResetKey}
      />
    );
  }
);
