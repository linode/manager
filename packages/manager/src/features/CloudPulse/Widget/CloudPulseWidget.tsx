import { Font } from '@akamai/cds-tokens';
import { useProfile, useQueryClient, useRegionsQuery } from '@linode/queries';
import { Box, Paper, TooltipIcon, Typography } from '@linode/ui';
import { GridLegacy, Stack } from '@mui/material';
import { DateTime } from 'luxon';
import React from 'react';

import { DismissibleBanner } from 'src/components/DismissibleBanner/DismissibleBanner';
import { Link } from 'src/components/Link';
import { useFlags } from 'src/hooks/useFlags';
import { useCloudPulseMetricsQuery } from 'src/queries/cloudpulse/metrics';

import { useBlockStorageFetchOptions } from '../Alerts/CreateAlert/Criteria/DimensionFilterValue/useBlockStorageFetchOptions';
import { useFirewallFetchOptions } from '../Alerts/CreateAlert/Criteria/DimensionFilterValue/useFirewallFetchOptions';
import { useCloudPulseContext } from '../Context/useCloudPulseContext';
import { WidgetFilterGroupByRenderer } from '../GroupBy/WidgetFilterGroupByRenderer';
import { CloudPulseTooltip } from '../shared/CloudPulseTooltip';
import {
  generateGraphData,
  getCloudPulseMetricRequest,
  isInferenceModelArray,
} from '../Utils/CloudPulseWidgetUtils';
import {
  AGGREGATE_FUNCTION,
  GROUP_BY,
  REGION,
  RESOURCE_ID,
  SIZE,
  TIME_GRANULARITY,
} from '../Utils/constants';
import {
  constructAdditionalRequestFilters,
  constructWidgetDimensionFilters,
} from '../Utils/FilterBuilder';
import { FILTER_CONFIG } from '../Utils/FilterConfig';
import {
  convertValueToUnit,
  generateCurrentUnit,
  multiplier,
} from '../Utils/unitConversion';
import { useAclpPreference } from '../Utils/UserPreference';
import {
  convertStringToCamelCasesWithSpaces,
  getFilteredDimensions,
  getOrderedAreas,
} from '../Utils/utils';
import {
  isCloudPulseMetricsResponse,
  isHumanizableUnit,
} from './CloudPulseSingleCellUtils';
import { CloudPulseAggregateFunction } from './components/CloudPulseAggregateFunction';
import { CloudPulseGraphPdfWrapper } from './components/CloudPulseGraphPdfWrapper';
import { CloudPulseGraphPicker } from './components/CloudPulseGraphPicker';
import { CloudPulseIntervalSelect } from './components/CloudPulseIntervalSelect';
import { CloudPulseDimensionFiltersSelect } from './components/DimensionFilters/CloudPulseDimensionFiltersSelect';
import { ZoomIcon } from './components/Zoomer';
import { CloudPulseWidgetCSVDownloader } from './csv/CloudPulseWidgetCSVDownloader';
import { buildWidgetFilterString } from './csv/CloudPulseWidgetCSVUtils';

import type { FilterValueType } from '../Dashboard/CloudPulseDashboardLanding';
import type { CloudPulseResources } from '../shared/CloudPulseResourcesSelect';
import type { MetricsDimensionFilter } from './components/DimensionFilters/types';
import type { Metrics } from '@akamai/compute-ui-core/api';
import type {
  CloudPulseServiceType,
  DateTimeWithPreset,
  Filters,
  MetricDefinition,
  TimeGranularity,
  Widgets,
} from '@linode/api-v4';
import type { DataPlot, DataSet } from 'src/components/chartTypes';
import type { MetricsDisplayRow } from 'src/components/LineGraph/MetricsDisplay';

const CPU_USAGE_METRIC = 'vm_cpu_usage_pct';
const CPU_USAGE_BANNER_PREFERENCE_KEY = 'compute-cpu-usage-normalization';
const CPU_USAGE_DOCS_URL =
  'https://techdocs.akamai.com/cloud-computing/docs/transition-to-new-metrics-and-alerts';

export interface CloudPulseWidgetProperties {
  /**
   * Apart from above explicit filters, any additional filters for metrics endpoint will go here
   */
  additionalFilters?: CloudPulseMetricsAdditionalFilters[];

  /**
   * Aria label for this widget
   */
  ariaLabel?: string;

  /**
   * token to fetch metrics data
   */
  authToken?: string;

  /**
   * metrics defined of this widget
   */
  availableMetrics: MetricDefinition | undefined;

  /**
   * ID of the selected dashboard
   */
  dashboardId: number;

  /**
   * time duration to fetch the metrics data in this widget
   */
  duration: DateTimeWithPreset;

  /**
   * entity ids selected by user to show metrics for
   */
  entityIds: string[];

  /**
   * Any error to be shown in this widget
   */
  errorLabel?: string;

  /**
   * Group by selected on global filter
   */
  globalFilterGroupBy: string[];

  /**
   * False when the widget's group is mounted but hidden behind another tab.
   */
  isActiveGroup?: boolean;

  /**
   * Jwe token fetching status check
   */
  isJweTokenFetching: boolean;

  /**
   * Selected linode region for the widget
   */
  linodeRegion?: string;

  /**
   * Selected region for the widget
   */
  region?: string;

  /**
   * List of resources available of selected service type
   */
  resources: CloudPulseResources[];

  /**
   * optional flag to check whether changes should be stored in preferences or not (in case this component is reused)
   */
  savePref?: boolean;

  /**
   * Service type selected by user
   */
  serviceType: CloudPulseServiceType;

  /**
   * Flag to indicate whether to show the non-table legend in the widget
   */
  showNonTableLegend?: boolean;

  /**
   * optional timestamp to pass as react query param to forcefully re-fetch data
   */
  timeStamp?: number;
  /**
   * this should come from dashboard, which maintains map for service types in a separate API call
   */
  unit: string;

  /**
   * color index to be selected from available them if not theme is provided by user
   */
  useColorIndex?: number;

  /**
   * this comes from dashboard, has inbuilt metrics, agg_func,group_by,filters,gridsize etc , also helpful in publishing any changes
   */
  widget: Widgets;
}

export interface CloudPulseMetricsAdditionalFilters {
  filterKey: string;
  filterValue: FilterValueType;
}

export interface LegendRow {
  data: Metrics;
  format: (value: number) => {};
  legendColor: string;
  legendTitle: string;
}

export const CloudPulseWidget = (props: CloudPulseWidgetProperties) => {
  const { updateWidgetPreference: updatePreferences } = useAclpPreference();
  const { data: profile } = useProfile();

  const [widget, setWidget] = React.useState<Widgets>({ ...props.widget });
  const [groupBy, setGroupBy] = React.useState<string[] | undefined>(
    props.widget.group_by
  );
  const [groupByLabels, setGroupByLabels] = React.useState<
    string[] | undefined
  >(undefined);
  const [isZoomed, setIsZoomed] = React.useState(false);
  const [zoomRange, setZoomRange] = React.useState<{
    left: 'dataMin' | number;
    right: 'dataMax' | number;
  }>();

  const [hiddenLegendKeys, setHiddenLegendKeys] = React.useState<string[]>([]);

  const {
    globalFilterGroupBy,
    additionalFilters,
    ariaLabel,
    authToken,
    availableMetrics,
    duration,
    entityIds,
    isJweTokenFetching,
    resources,
    savePref,
    serviceType,
    timeStamp,
    unit,
    widget: widgetProp,
    linodeRegion,
    dashboardId,
    region,
    showNonTableLegend = false,
    isActiveGroup = true,
  } = props;
  const [dimensionFilters, setDimensionFilters] = React.useState<
    MetricsDimensionFilter[] | undefined
  >(widget.filters);

  const timezone =
    duration.timeZone ?? profile?.timezone ?? DateTime.local().zoneName;

  const flags = useFlags();
  const useCdsSelect = flags.aclp?.useCdsSelect === true;
  const scaledWidgetUnit = React.useRef(generateCurrentUnit(unit));
  const filterConfig = FILTER_CONFIG.get(dashboardId);

  const jweTokenExpiryError = 'Token expired';
  const { data: regions } = useRegionsQuery();
  const linodesFetch = useFirewallFetchOptions({
    dimensionLabel: 'linode_id',
    type: 'metrics',
    entities: entityIds,
    regions: linodeRegion // if linode region is selected, filter regions to only that region else pass all regions
      ? (regions?.filter(({ id }) => id === linodeRegion) ?? [])
      : regions,
    scope: 'entity',
    serviceType,
    associatedEntityType: FILTER_CONFIG.get(dashboardId)?.associatedEntityType,
  });
  const vpcFetch = useFirewallFetchOptions({
    dimensionLabel: 'vpc_subnet_id',
    type: 'metrics',
    entities: entityIds,
    regions: linodeRegion // if linode region is selected, filter regions to only that region else pass all regions
      ? (regions?.filter(({ id }) => id === linodeRegion) ?? [])
      : regions,
    scope: 'entity',
    serviceType,
    associatedEntityType: FILTER_CONFIG.get(dashboardId)?.associatedEntityType,
  });
  const linodeFromVolumes = useBlockStorageFetchOptions({
    entities: entityIds,
    dimensionLabel: 'linode_id',
    regions: region // if region is selected, filter regions to only that region else pass all regions
      ? (regions?.filter(({ id }) => id === region) ?? [])
      : regions,
    type: 'metrics',
    scope: 'entity',
    serviceType,
  });
  const {
    getGlobalSelectedDashboard,
    getGlobalFilterData,
    getGlobalGroupBy,
    isExporting,
    setWidgetLoading,
  } = useCloudPulseContext();
  // Determine which fetch object is relevant for linodes
  const activeLinodeFetch =
    serviceType === 'blockstorage' ? linodeFromVolumes : linodesFetch;

  // Combine loading states
  const isLoadingFilters = activeLinodeFetch.isLoading || vpcFetch.isLoading;

  const excludeDimensionFilters = React.useMemo(() => {
    return (
      FILTER_CONFIG.get(dashboardId)
        ?.filters.filter(
          ({ configuration }) => configuration.dimensionKey !== undefined
        )
        .map(({ configuration }) => configuration.dimensionKey) ?? []
    );
  }, [dashboardId]);
  const filteredDimensions = React.useMemo(() => {
    return excludeDimensionFilters && excludeDimensionFilters.length > 0
      ? availableMetrics?.dimensions.filter(
          ({ dimension_label: dimensionLabel }) =>
            !excludeDimensionFilters.includes(dimensionLabel)
        )
      : availableMetrics?.dimensions;
  }, [availableMetrics?.dimensions, excludeDimensionFilters]);

  const filteredSelections = React.useMemo(() => {
    if (isLoadingFilters || !flags.aclp?.showWidgetDimensionFilters) {
      return dimensionFilters ?? [];
    }

    return getFilteredDimensions({
      dimensions: filteredDimensions ?? [],
      linodes: activeLinodeFetch,
      vpcs: vpcFetch,
      dimensionFilters,
    });
  }, [
    activeLinodeFetch,
    dimensionFilters,
    filteredDimensions,
    flags.aclp?.showWidgetDimensionFilters,
    isLoadingFilters,
    vpcFetch,
  ]);

  const filters: Filters[] | undefined = React.useMemo(() => {
    return additionalFilters?.length ||
      widget?.filters?.length ||
      dimensionFilters?.length
      ? [
          ...constructAdditionalRequestFilters(additionalFilters ?? []),
          ...[...(constructWidgetDimensionFilters(filteredSelections) ?? [])], // dashboard level filters followed by widget filters
        ]
      : undefined;
  }, [
    additionalFilters,
    widget?.filters?.length,
    dimensionFilters?.length,
    filteredSelections,
  ]);

  /**
   *
   * @param zoomInValue: True if zoom in clicked &  False if zoom out icon clicked
   */
  const handleZoomToggle = React.useCallback((zoomInValue: boolean) => {
    if (savePref) {
      updatePreferences(widget.label, {
        [SIZE]: zoomInValue ? 12 : 6,
      });
    }

    setWidget((currentWidget: Widgets) => {
      return {
        ...currentWidget,
        size: zoomInValue ? 12 : 6,
      };
    });
  }, []);

  /**
   *
   * @param aggregateValue: aggregate function select from AggregateFunction component
   */
  const handleAggregateFunctionChange = React.useCallback(
    (aggregateValue: string) => {
      // To avoid updation if user again selected the currently selected value from drop down.

      if (savePref) {
        updatePreferences(widget.label, {
          [AGGREGATE_FUNCTION]: aggregateValue,
        });
      }

      setWidget((currentWidget: Widgets) => {
        return {
          ...currentWidget,
          aggregate_function: aggregateValue,
        };
      });
    },
    []
  );

  /**
   *
   * @param intervalValue : TimeGranularity object selected from the interval select
   * @param reason : 'user' for a manual pick, 'duration-change' when the duration
   * invalidated the previous selection (already persisted by the global duration update)
   */
  const handleIntervalChange = React.useCallback(
    (intervalValue: TimeGranularity, reason: 'duration-change' | 'user') => {
      if (savePref && reason === 'user') {
        updatePreferences(widget.label, {
          [TIME_GRANULARITY]: { ...intervalValue },
        });
      }

      setWidget((currentWidget: Widgets) => {
        return {
          ...currentWidget,
          time_granularity: { ...intervalValue },
        };
      });
    },
    [savePref, updatePreferences, widget.label]
  );
  const handleGroupByChange = React.useCallback(
    (
      selectedGroupBy: string[],
      selectGroupByLabels: string[],
      savePreferences?: boolean
    ) => {
      if (savePreferences) {
        updatePreferences(widget.label, {
          [GROUP_BY]: selectedGroupBy,
        });
      }
      setGroupBy(selectedGroupBy);
      setGroupByLabels(selectGroupByLabels);
    },
    []
  );

  const handleDimensionFiltersChange = React.useCallback(
    (selectedFilters: MetricsDimensionFilter[]) => {
      if (savePref && serviceType !== 'inference') {
        // we don't have dimension filters for inference service
        updatePreferences(widget.label, {
          filters: selectedFilters
            .map((filter) => {
              if (
                filter.value !== null &&
                filter.dimension_label !== null &&
                filter.operator !== null
              ) {
                return {
                  dimension_label: filter.dimension_label,
                  operator: filter.operator,
                  value: filter.value,
                };
              } else {
                return undefined;
              }
            })
            .filter((filter) => filter !== undefined),
        });
      }
      setDimensionFilters(selectedFilters);
    },
    [savePref, serviceType, updatePreferences, widget.label]
  );

  const handleZoomStateChange = React.useCallback(
    (zoomed: boolean, left: 'dataMin' | number, right: 'dataMax' | number) => {
      setIsZoomed(zoomed);
      setZoomRange({ left, right });
    },
    []
  );

  const onHiddenAreasChange = React.useCallback(
    (hiddenKeys: string[]) => {
      setHiddenLegendKeys(hiddenKeys);
    },
    [setHiddenLegendKeys]
  );

  const queryClient = useQueryClient();
  const {
    data: metricsList,
    error,
    isLoading,
    status,
  } = useCloudPulseMetricsQuery(
    serviceType,
    {
      ...getCloudPulseMetricRequest({
        duration,
        entityIds,
        resources,
        widget,
        groupBy: [...globalFilterGroupBy, ...(groupBy ?? [])],
        linodeRegion,
        region,
        serviceType,
      }),
      include_aggregations:
        widget.summary_level_aggregate_function !== undefined,
      filters, // any additional dimension filters will be constructed and passed here
      ...(widget.topN
        ? {
            topN: widget.topN,
          }
        : {}),
      ...(widget.include_others
        ? {
            include_others: widget.include_others,
          }
        : {}),
    },
    {
      isFiltersLoading: isLoadingFilters,
      authToken,
      isFlags: Boolean(flags && !isJweTokenFetching),
      label: widget.label,
      timeStamp,
      url: flags.aclpReadEndpoint!,
      shouldRefresh: !isZoomed && isActiveGroup,
      isActiveGroup: isActiveGroup ?? false,
    }
  );
  let data: DataSet[] = [];

  let legendRows: MetricsDisplayRow[] = [];
  let currentUnit = unit;
  let areas: DataPlot[] = [];
  const variant = widget.chart_type;
  if (!isLoading && metricsList) {
    const cachedModels = queryClient
      .getQueryCache()
      .get('["allInferenceModels"]')?.state.data;
    const generatedData = generateGraphData({
      label: widget.label,
      metricsList,
      resources,
      status,
      unit,
      serviceType,
      groupBy: [...globalFilterGroupBy, ...(groupBy ?? [])],
      metricLabel: availableMetrics?.label,
      humanizableUnits: flags.aclp?.humanizableUnits ?? [],
      models: isInferenceModelArray(cachedModels) ? cachedModels : [],
    });

    data = generatedData.dimensions;
    legendRows = generatedData.legendRowsData;
    scaledWidgetUnit.current = generatedData.unit; // here state doesn't matter, as this is always the latest re-render
    currentUnit = generatedData.unit;
    areas = getOrderedAreas(widget.chart_type, generatedData.areas);
  }

  const metricsApiCallError = error?.[0]?.reason;
  const start = DateTime.fromISO(duration.start, { zone: 'GMT' });
  const end = DateTime.fromISO(duration.end, { zone: 'GMT' });
  const hours = end.diff(start, 'hours').hours;
  const tickFormat = hours <= 24 ? 'hh:mm a' : 'LLL dd';

  const zoomResetKey = React.useMemo(() => {
    const { preset, start, end, timeZone } = props.duration;

    if (preset) {
      return `preset:${preset}`;
    }
    if (!start || !end || !timeZone) {
      return 'custom:missing-params';
    }

    return `custom:${start},${end},${timeZone}`;
  }, [props.duration]);

  const widgetLoading =
    isLoading ||
    metricsApiCallError === jweTokenExpiryError ||
    isJweTokenFetching;

  React.useEffect(() => {
    if (
      filteredSelections.length !== (dimensionFilters?.length ?? 0) &&
      !linodesFetch.isLoading &&
      !vpcFetch.isLoading &&
      !linodeFromVolumes.isLoading
    ) {
      handleDimensionFiltersChange(filteredSelections);
    }
  }, [
    filteredSelections,
    dimensionFilters,
    handleDimensionFiltersChange,
    linodesFetch.isLoading,
    vpcFetch.isLoading,
    linodeFromVolumes.isLoading,
  ]);
  React.useEffect(() => {
    setWidgetLoading(widget.label, widgetLoading);
  }, [widgetLoading, setWidgetLoading, widget.label]);
  const filterData = getGlobalFilterData();
  const description = widget.description?.trim()
    ? widget.description
    : convertStringToCamelCasesWithSpaces(widget.label);

  const isMaximizedWidget = widget.size === 12;

  const aggregateFunction = widget.summary_level_aggregate_function;
  const aggregateValue =
    isCloudPulseMetricsResponse(metricsList) && aggregateFunction
      ? metricsList.data.aggregations?.find(
          (aggregation) =>
            `${widget.aggregate_function}_${widget.metric}` ===
            aggregation.metric
        )?.stats[aggregateFunction]
      : undefined;

  const sourceUnitMultiplier =
    multiplier[generateCurrentUnit(widget.unit)] ?? 1;

  const scaledAggregateValue =
    aggregateValue === undefined
      ? undefined
      : convertValueToUnit(aggregateValue * sourceUnitMultiplier, currentUnit);

  // Build comprehensive filter string for widget
  const filterString = buildWidgetFilterString({
    widget,
    groupBy: groupByLabels,
    dimensionFilters,
    filteredDimensions,
    serviceType,
    zoomRange,
    timezone,
    totalAggregateValue: scaledAggregateValue,
    summaryAggregateFunction: widget.summary_level_aggregate_function,
  });

  // Determine if there's an error to display
  const hasError =
    status === 'error' && metricsApiCallError !== jweTokenExpiryError;
  const errorText = hasError
    ? (metricsApiCallError ?? 'Error while rendering graph')
    : undefined;
  const resourceLabels = resources
    .filter((resource) => entityIds.includes(resource.id.toString()))
    .map((resource) => resource.label);
  const isWidgetGroupByNotNeeded =
    getGlobalSelectedDashboard()?.widget_groups?.some(
      (widgetGroup) => widgetGroup.group_by_type === 'toggles'
    );
  return (
    <>
      <GridLegacy container item lg={widget.size} xs={12}>
        <Stack
          spacing={2}
          sx={{
            flexGrow: 1,
          }}
        >
          <Paper
            data-qa-widget={convertStringToCamelCasesWithSpaces(widget.label)}
            sx={{ flexGrow: 1 }}
          >
            <Stack
              direction={{ sm: 'row' }}
              sx={{
                alignItems: 'center',
                gap: { sm: 0, xs: 2 },
                justifyContent: { sm: 'space-between' },
                marginBottom: 1,
                padding: 1,
              }}
            >
              <Box
                sx={{
                  alignItems: 'center',
                  display: 'flex',
                  flex: isMaximizedWidget ? '0 0 auto' : 1,
                  gap: 1,
                  minWidth: {
                    sm: isMaximizedWidget ? 0 : useCdsSelect ? 278 : 200,
                    xs: 0,
                  },
                }}
              >
                <Typography
                  marginLeft={1}
                  sx={{
                    fontSize: Font.FontSize.Xs,
                    flex: isMaximizedWidget ? '0 0 auto' : '0 1 auto',
                    minWidth: 0,
                    overflow: isMaximizedWidget ? 'visible' : 'hidden',
                    textOverflow: isMaximizedWidget ? 'unset' : 'clip',
                    whiteSpace: isMaximizedWidget ? 'nowrap' : 'normal',
                  }}
                  variant="h2"
                >
                  {convertStringToCamelCasesWithSpaces(widget.label)} (
                  {scaledWidgetUnit.current}
                  {unit.endsWith('ps') &&
                  !scaledWidgetUnit.current.endsWith('ps')
                    ? '/s'
                    : ''}
                  )
                </Typography>
                <TooltipIcon
                  labelTooltipIconSize="small"
                  placement="bottom-end"
                  status="info"
                  sxTooltipIcon={{
                    flexShrink: 0,
                    p: 0,
                  }}
                  text={
                    <Typography
                      sx={{
                        whiteSpace: 'pre-line',
                        wordBreak: 'break-word',
                      }}
                      variant="body2"
                    >
                      {description}
                    </Typography>
                  }
                  width={300}
                />
              </Box>
              <Stack
                direction={{ sm: 'row' }}
                sx={() => ({
                  flex: { sm: 3, xs: 0 },
                  justifyContent: 'end',
                  alignItems: 'center',
                  gap: 1,
                  width: { sm: 'inherit', xs: '100%' },
                })}
              >
                <Box
                  sx={
                    useCdsSelect
                      ? {
                          display: 'flex',
                          flex: '0 0 140px',
                          gap: 1,
                          width: '140px',
                        }
                      : { display: 'contents' }
                  }
                >
                  {availableMetrics?.scrape_interval && (
                    <CloudPulseIntervalSelect
                      defaultInterval={widgetProp?.time_granularity}
                      duration={duration}
                      onIntervalChange={handleIntervalChange}
                      scrapeInterval={availableMetrics.scrape_interval}
                    />
                  )}
                  {Boolean(
                    availableMetrics?.available_aggregate_functions?.length
                  ) && (
                    <CloudPulseAggregateFunction
                      availableAggregateFunctions={
                        availableMetrics!.available_aggregate_functions
                      }
                      defaultAggregateFunction={widgetProp?.aggregate_function}
                      onAggregateFuncChange={handleAggregateFunctionChange}
                    />
                  )}
                </Box>
                <Box
                  sx={{
                    alignItems: 'center',
                    display: 'flex',
                    gap: 1,
                    marginLeft: { sm: 1, xs: 0 },
                  }}
                >
                  {flags.aclp?.showWidgetDimensionFilters &&
                    serviceType !== 'inference' && (
                      <CloudPulseDimensionFiltersSelect
                        dashboardId={dashboardId}
                        dimensionOptions={filteredDimensions ?? []}
                        drawerLabel={availableMetrics?.label ?? ''}
                        handleSelectionChange={handleDimensionFiltersChange}
                        selectedDimensions={filteredSelections}
                        selectedEntities={entityIds}
                        selectedRegions={
                          linodeRegion ? [linodeRegion] : undefined
                        }
                        serviceType={serviceType}
                      />
                    )}
                  {filterConfig && flags.aclp?.enableCSVDownload && (
                    <CloudPulseTooltip
                      key="csv-download-tooltip"
                      placement="bottom-end"
                      title="Download CSV"
                    >
                      <CloudPulseWidgetCSVDownloader
                        dashboardName={
                          getGlobalSelectedDashboard()?.label ?? ''
                        }
                        data={data}
                        dimensionFilters={dimensionFilters ?? []}
                        dimensionOptions={filteredDimensions ?? []}
                        duration={duration}
                        filterConfig={filterConfig}
                        filters={
                          !savePref // contextual view
                            ? {
                                ...(filterData || { id: {} }),
                                label: {
                                  ...(filterData?.label || {}),
                                  [RESOURCE_ID]: resourceLabels ?? [],
                                  ...(region && {
                                    [REGION]: [
                                      regions?.find(({ id }) => id === region)
                                        ?.label ?? region,
                                    ],
                                  }),
                                },
                              }
                            : filterData
                        }
                        groupBy={[...getGlobalGroupBy(), ...(groupBy ?? [])]}
                        isDataLoading={isLoading || isJweTokenFetching}
                        serviceType={serviceType}
                        summaryAggregateFunction={
                          widget.summary_level_aggregate_function
                        }
                        totalAggregateValue={scaledAggregateValue}
                        widget={widget}
                        zoomRange={zoomRange}
                      />
                    </CloudPulseTooltip>
                  )}
                  {!isWidgetGroupByNotNeeded && (
                    <WidgetFilterGroupByRenderer
                      dashboardId={dashboardId}
                      handleChange={handleGroupByChange}
                      label={widget.label}
                      metric={widget.metric}
                      preferenceGroupBy={groupBy}
                      savePreferences={savePref}
                      serviceType={serviceType}
                    />
                  )}
                  <ZoomIcon
                    handleZoomToggle={handleZoomToggle}
                    zoomIn={widget?.size === 12}
                  />
                </Box>
              </Stack>
            </Stack>
            {serviceType === 'linode' && widget.metric === CPU_USAGE_METRIC && (
              <DismissibleBanner
                options={{ label: 'Compute CPU usage normalization' }}
                preferenceKey={CPU_USAGE_BANNER_PREFERENCE_KEY}
                sx={{ marginTop: 1, marginBottom: 1 }}
                variant="info"
              >
                <Typography fontSize="inherit">
                  CPU usage is now normalized across all CPU cores (0-100%).
                  This is a difference in how usage is reported, not in compute
                  capacity. <Link to={CPU_USAGE_DOCS_URL}>Learn more</Link>
                </Typography>
              </DismissibleBanner>
            )}
            <CloudPulseGraphPicker
              aggregateValue={scaledAggregateValue}
              aggregationFunction={widget.summary_level_aggregate_function}
              areas={areas}
              ariaLabel={ariaLabel ? ariaLabel : ''}
              data={data}
              dotRadius={1.5}
              error={
                status === 'error' &&
                metricsApiCallError !== jweTokenExpiryError // show the error only if the error is not related to token expiration
                  ? (metricsApiCallError ?? 'Error while rendering graph')
                  : undefined
              }
              height={424}
              isHumanizationNeeded={isHumanizableUnit(
                flags.aclp?.humanizableUnits ?? [],
                currentUnit
              )}
              legendRows={showNonTableLegend ? undefined : legendRows}
              loading={widgetLoading} // keep loading until we are trying to fetch the refresh token
              onHiddenDataPlotChanges={onHiddenAreasChange}
              onZoomChange={handleZoomStateChange}
              showDot
              showLegend={data.length !== 0}
              timezone={timezone}
              unit={`${currentUnit}${unit.endsWith('ps') ? '/s' : ''}`}
              variant={variant !== 'kpi' ? variant : 'line'}
              widgetLabel={widget.label}
              xAxis={{ tickFormat, tickGap: 60 }}
              zoomResetKey={
                zoomResetKey // key to reset zoom when duration changes
              }
            />
          </Paper>
        </Stack>
      </GridLegacy>
      {isExporting && isActiveGroup && (
        <Box
          sx={{
            position: 'absolute',
            visibility: 'hidden',
            width: '100%',
          }}
        >
          <CloudPulseGraphPdfWrapper
            areas={areas}
            ariaLabel={`${widget.label}-pdf`}
            data={data}
            dotRadius={1.5}
            errorText={errorText}
            filterString={filterString}
            height={424}
            hiddenLegendRows={hiddenLegendKeys}
            legendRows={legendRows}
            loading={widgetLoading} // keep loading until we are trying to fetch the refresh token
            resourceLabels={resourceLabels?.join(', ')}
            showDot
            timezone={timezone}
            unit={`${currentUnit}${unit.endsWith('ps') ? '/s' : ''}`}
            variant={widget.chart_type !== 'kpi' ? widget.chart_type : 'line'}
            widgetLabel={widget.label}
            widgetLabelWithUnit={`${convertStringToCamelCasesWithSpaces(widget.label)} (${currentUnit}${unit.endsWith('ps') && !currentUnit.endsWith('ps') ? '/s' : ''})`}
            xAxis={{ tickFormat, tickGap: 60 }}
            zoomRange={zoomRange}
            zoomResetKey="static-pdf"
          />
        </Box>
      )}
    </>
  );
};
