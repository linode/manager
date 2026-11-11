import React from 'react';

import { SingleKpiChart } from 'src/components/SingleKpiChart';
import { useFlags } from 'src/hooks/useFlags';
import { useCloudPulseMetricsQuery } from 'src/queries/cloudpulse/metrics';

import { getCloudPulseMetricRequest } from '../Utils/CloudPulseWidgetUtils';
import { constructAdditionalRequestFilters } from '../Utils/FilterBuilder';
import { humanizeLargeData } from '../Utils/utils';
import {
  getMetricResponseAggregateValue,
  getPercentageChange,
  getPreviousDuration,
  getSingleCellDisplayValue,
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

    const previousDuration = React.useMemo(
      () => getPreviousDuration(duration),
      [duration]
    );

    const {
      data: metricsList,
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
    const { data: deltaList, isLoading: isDeltaLoading } =
      useCloudPulseMetricsQuery(
        serviceType,
        {
          ...getCloudPulseMetricRequest({
            duration: previousDuration ?? duration,
            entityIds,
            resources,
            widget,
            linodeRegion,
            region,
            serviceType,
          }),
          include_aggregations: serviceType === 'inference',
          filters: filters.length
            ? [...filters, ...(widget.filters ?? [])]
            : undefined,
        },
        {
          authToken,
          isFlags: Boolean(flags && !isJweTokenFetching),
          label: `${widget.label}-previous-period`,
          timeStamp,
          url: flags.aclpReadEndpoint!,
          shouldRefresh: isActiveGroup,
          isActiveGroup: Boolean(isActiveGroup && previousDuration),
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

    const deltaChartData = React.useMemo(() => {
      if (!isCloudPulseMetricsResponse(deltaList)) {
        return [];
      }

      return (
        deltaList.data.result[0]?.values.map(([timestamp, val]) => ({
          timestamp: Number(timestamp),
          value: val === null ? null : Number(val),
        })) ?? []
      );
    }, [deltaList]);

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

    const deltaAggregateValue = React.useMemo(() => {
      if (deltaList === undefined) {
        return undefined;
      }

      const aggregateFunction =
        widget.summary_level_aggregate_function ?? 'sum';
      return getMetricResponseAggregateValue({
        aggFunction: aggregateFunction,
        data: deltaChartData,
        metricName: `${widget.aggregate_function}_${widget.metric}`,
        metricsResponse: isCloudPulseMetricsResponse(deltaList)
          ? deltaList
          : undefined,
      });
    }, [
      deltaChartData,
      deltaList,
      widget.aggregate_function,
      widget.metric,
      widget.summary_level_aggregate_function,
    ]);
    const aggregateValueDelta =
      deltaAggregateValue === undefined
        ? undefined
        : metricResponseAggregateValue - deltaAggregateValue;
    const percentageChange = getPercentageChange(
      aggregateValueDelta,
      deltaAggregateValue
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
        error={isError ? 'An error occurred' : undefined}
        isLoading={isLoading || isJweTokenFetching || isDeltaLoading}
        label={`${widget.label} (${maxUnit}${widget.unit.endsWith('ps') && !maxUnit.endsWith('ps') ? '/s' : ''})`}
        percentageChange={percentageChange}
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
