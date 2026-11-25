import React from 'react';

import { generateNonTimedChartData } from '../Utils/CloudPulseNonTimedWidgetUtils';
import {
  generateGraphData,
  isInferenceModelArray,
} from '../Utils/CloudPulseWidgetUtils';
import { getOrderedAreas } from '../Utils/utils';

import type { CloudPulseResources } from '../shared/CloudPulseResourcesSelect';
import type {
  CloudPulseMetricsResponse,
  CloudPulseServiceType,
  Widgets,
} from '@linode/api-v4';
import type { DataPlot, DataSet } from 'src/components/chartTypes';
import type { MetricsDisplayRow } from 'src/components/LineGraph/MetricsDisplay';
import type {
  PieOrDonutChartData,
  PieOrDonutChartLegendRow,
} from 'src/components/PieOrDonutChart/types';

/**
 * Chart types that aggregate a whole time range into a single value per series
 * instead of plotting values over time.
 */
export const NON_TIMED_CHART_TYPES: Widgets['chart_type'][] = ['pie', 'donut'];

export const isTimedChartType = (chartType: Widgets['chart_type']) =>
  !NON_TIMED_CHART_TYPES.includes(chartType);

export interface TimedWidgetChartData {
  areas: DataPlot[];
  data: DataSet[];
  isTimed: true;
  legendRows: MetricsDisplayRow[];
  unit: string;
}

export interface NonTimedWidgetChartData {
  data: PieOrDonutChartData[];
  isTimed: false;
  legendRows: PieOrDonutChartLegendRow[];
  unit: string;
  valueFormatter?: (value: number) => string;
}

export type WidgetChartData = NonTimedWidgetChartData | TimedWidgetChartData;

interface UseCloudPulseWidgetChartDataOptions {
  /**
   * Group-by dimensions selected in the global dashboard filters.
   */
  globalFilterGroupBy: string[];
  /**
   * Additional group-by dimensions selected for the widget.
   */
  groupBy?: string[];
  /**
   * Units whose values can be formatted using abbreviated notation.
   */
  humanizableUnits?: string[];
  /**
   * Whether the metrics request is currently loading.
   */
  isLoading: boolean;
  /**
   * Metric label used to construct series names.
   */
  metricLabel?: string;
  /**
   * Metrics response used to generate chart data.
   */
  metricsList?: CloudPulseMetricsResponse;
  /**
   * Inference models from the query cache, used to label inference series.
   */
  models: unknown;
  /**
   * Resources used to resolve series labels.
   */
  resources: CloudPulseResources[];
  /**
   * Service type associated with the widget's metrics.
   */
  serviceType: CloudPulseServiceType;
  /**
   * Current status of the metrics request.
   */
  status: 'error' | 'pending' | 'success';
  /**
   * Source unit used to scale and format metric values.
   */
  unit: string;
  /**
   * Widget aggregation function, chart type, and label.
   */
  widget: Pick<Widgets, 'aggregate_function' | 'chart_type' | 'label'>;
}

export const useCloudPulseWidgetChartData = ({
  globalFilterGroupBy,
  groupBy,
  humanizableUnits,
  isLoading,
  metricLabel,
  metricsList,
  models,
  resources,
  serviceType,
  status,
  unit,
  widget,
}: UseCloudPulseWidgetChartDataOptions): WidgetChartData => {
  const {
    aggregate_function: aggregateFunction,
    chart_type: chartType,
    label,
  } = widget;

  return React.useMemo(() => {
    const labelOptions = {
      groupBy: [...globalFilterGroupBy, ...(groupBy ?? [])],
      label,
      metricLabel,
      models: isInferenceModelArray(models) ? models : [],
      resources,
      serviceType,
      unit,
    };

    if (!isTimedChartType(chartType)) {
      const { slices, ...nonTimedData } = generateNonTimedChartData({
        ...labelOptions,
        aggregateFunction,
        humanizableUnits,
        metricsList:
          !isLoading && status === 'success' ? metricsList : undefined,
      });

      return { ...nonTimedData, data: slices, isTimed: false };
    }

    if (isLoading || !metricsList) {
      return { areas: [], data: [], isTimed: true, legendRows: [], unit };
    }

    const generatedData = generateGraphData({
      ...labelOptions,
      humanizableUnits: humanizableUnits ?? [],
      metricsList,
      status,
    });

    return {
      areas: getOrderedAreas(chartType, generatedData.areas),
      data: generatedData.dimensions,
      isTimed: true,
      legendRows: generatedData.legendRowsData,
      unit: generatedData.unit,
    };
  }, [
    aggregateFunction,
    chartType,
    globalFilterGroupBy,
    groupBy,
    humanizableUnits,
    isLoading,
    label,
    metricLabel,
    metricsList,
    models,
    resources,
    serviceType,
    status,
    unit,
  ]);
};
