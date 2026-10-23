import React from 'react';

import { SingleKpiChart } from 'src/components/SingleKpiChart';
import { useFlags } from 'src/hooks/useFlags';
import { useCloudPulseMetricsQuery } from 'src/queries/cloudpulse/metrics';

import { getCloudPulseMetricRequest } from '../Utils/CloudPulseWidgetUtils';
import { constructAdditionalRequestFilters } from '../Utils/FilterBuilder';
import { humanizeLargeData } from '../Utils/utils';
import {
  getMetricResponseAggregateValue,
  getSingleCellDisplayValue,
  getWidgetPeriodLabel,
  isCloudPulseMetricsResponse,
  isHumanizableUnit,
} from './CloudPulseSingleCellUtils';

import type { CloudPulseWidgetProperties } from './CloudPulseWidget';

export const CloudPulseSingleCellWidget = React.memo(
  (props: CloudPulseWidgetProperties) => {
    const flags = useFlags();
    const {
      duration,
      entityIds,
      resources,
      widget,
      linodeRegion,
      region,
      serviceType,
      authToken,
      isJweTokenFetching,
      timeStamp,
      additionalFilters,
      isActiveGroup,
    } = props;

    const filters = constructAdditionalRequestFilters(additionalFilters ?? []); // any global level filters should be passed

    const {
      data: metricsList,
      error,
      isError,
      isLoading,
    } = useCloudPulseMetricsQuery(
      serviceType,
      {
        ...getCloudPulseMetricRequest({
          duration,
          entityIds,
          resources,
          widget,
          linodeRegion,
          region,
          serviceType,
        }),
        include_aggregations:
          widget.summary_level_aggregate_function !== undefined,
        filters: filters.length
          ? [...filters, ...(widget.filters ?? [])]
          : undefined,
      },
      {
        authToken,
        isFlags: Boolean(flags && !isJweTokenFetching),
        label: widget.label,
        timeStamp,
        url: flags.aclpReadEndpoint!,
        shouldRefresh: isActiveGroup,
        isActiveGroup: isActiveGroup ?? false,
      }
    );
    const singleMetricChartData = React.useMemo(() => {
      if (!isCloudPulseMetricsResponse(metricsList)) {
        return [];
      }

      // TypeScript automatically knows metricsList is CloudPulseMetricsResponse here
      return (
        metricsList.data.result[0]?.values.map(([timestamp, val]) => ({
          timestamp: Number(timestamp),
          value: val === null ? null : Number(val),
        })) ?? []
      );
    }, [metricsList]);

    const metricResponseAggregateValue = React.useMemo(() => {
      const aggregateFunction =
        widget.summary_level_aggregate_function ?? 'sum';
      return getMetricResponseAggregateValue({
        aggFunction: aggregateFunction,
        data: singleMetricChartData,
        metricName: `${widget.aggregate_function}_${widget.metric}`,
        metricsResponse: isCloudPulseMetricsResponse(metricsList)
          ? metricsList
          : undefined,
      });
    }, [
      metricsList,
      singleMetricChartData,
      widget.aggregate_function,
      widget.metric,
      widget.summary_level_aggregate_function,
    ]);

    const periodLabel = React.useMemo(
      () => getWidgetPeriodLabel(duration, singleMetricChartData),
      [duration, singleMetricChartData]
    );

    const { unit: maxUnit, value: convertedValue } = getSingleCellDisplayValue(
      metricResponseAggregateValue,
      widget.unit
    );
    const shouldHumanizeValue = isHumanizableUnit(
      flags.aclp?.humanizableUnits ?? [],
      widget.unit
    );
    return (
      <SingleKpiChart
        chartData={singleMetricChartData}
        error={
          error && error.length > 0
            ? error[0].reason
            : isError
              ? 'Error While rendering graph'
              : undefined
        }
        isLoading={isLoading || isJweTokenFetching}
        label={`${widget.label} (${maxUnit}${widget.unit.endsWith('ps') && !maxUnit.endsWith('ps') ? '/s' : ''})`}
        periodLabel={periodLabel}
        value={
          convertedValue
            ? shouldHumanizeValue
              ? humanizeLargeData(convertedValue)
              : convertedValue
            : 0
        }
      />
    );
  }
);
