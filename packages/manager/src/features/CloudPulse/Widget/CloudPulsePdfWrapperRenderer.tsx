import React from 'react';

import { convertStringToCamelCasesWithSpaces } from '../Utils/utils';
import { CloudPulseGraphPdfWrapper } from './components/CloudPulseGraphPdfWrapper';
import { CloudPulseNonTimedGraphPdfWrapper } from './components/CloudPulseNonTimedGraphPdfWrapper';

import type { CloudPulseGraphPdfProps } from './components/CloudPulseGraphPdfWrapper';
import type { WidgetChartData } from './useCloudPulseWidgetChartData';
import type { Widgets } from '@linode/api-v4';

interface CloudPulsePdfWrapperRendererProps {
  /**
   * Chart data used to select and populate the PDF wrapper.
   */
  chartData: WidgetChartData;
  /**
   * Error text to include in the PDF.
   */
  errorText?: string;
  /**
   * Description of the filters applied to the widget.
   */
  filterString: string;
  /**
   * Names of the legend rows hidden from the chart.
   */
  hiddenLegendRows: string[];
  /**
   * Whether the widget is loading.
   */
  loading: boolean;
  /**
   * Labels of the selected resources.
   */
  resourceLabels?: string;
  /**
   * Time zone used for the timed chart's PDF export.
   */
  timezone: CloudPulseGraphPdfProps['timezone'];
  /**
   * Widget used for PDF metadata and rendering.
   */
  widget: Widgets;
  /**
   * Original widget unit, used to identify rate units.
   */
  widgetUnit: string;
  /**
   * X-axis configuration for the timed chart.
   */
  xAxis: CloudPulseGraphPdfProps['xAxis'];
  /**
   * Current zoom range to apply to the timed chart.
   */
  zoomRange?: CloudPulseGraphPdfProps['zoomRange'];
}

export const CloudPulsePdfWrapperRenderer = ({
  chartData,
  errorText,
  filterString,
  hiddenLegendRows,
  loading,
  resourceLabels,
  timezone,
  widget,
  widgetUnit,
  xAxis,
  zoomRange,
}: CloudPulsePdfWrapperRendererProps) => {
  const { unit: currentUnit } = chartData;
  const commonProps = {
    ariaLabel: `${widget.label}-pdf`,
    errorText,
    filterString,
    height: 424,
    hiddenLegendRows,
    loading,
    resourceLabels,
    unit: `${currentUnit}${widgetUnit.endsWith('ps') ? '/s' : ''}`,
    widgetLabel: widget.label,
    widgetLabelWithUnit: `${convertStringToCamelCasesWithSpaces(widget.label)} (${currentUnit}${widgetUnit.endsWith('ps') && !currentUnit.endsWith('ps') ? '/s' : ''})`,
  };

  if (chartData.isTimed) {
    return (
      <CloudPulseGraphPdfWrapper
        {...commonProps}
        areas={chartData.areas}
        data={chartData.data}
        dotRadius={1.5}
        legendRows={chartData.legendRows}
        showDot
        timezone={timezone}
        variant={widget.chart_type !== 'kpi' ? widget.chart_type : 'line'}
        xAxis={xAxis}
        zoomRange={zoomRange}
        zoomResetKey="static-pdf"
      />
    );
  }

  return (
    <CloudPulseNonTimedGraphPdfWrapper
      {...commonProps}
      data={chartData.data}
      legendRows={chartData.legendRows}
      valueFormatter={chartData.valueFormatter}
      variant={widget.chart_type === 'pie' ? 'pie' : 'donut'}
    />
  );
};
