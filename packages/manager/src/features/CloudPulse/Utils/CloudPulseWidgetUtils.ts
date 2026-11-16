import { Chart } from '@akamai/cds-tokens';
import { getMetrics } from '@akamai/compute-ui-core/api';
import { DateTimeRangePicker } from '@linode/ui';

import { DIMENSION_TRANSFORM_CONFIG } from '../shared/DimensionTransform';
import { ALL_API_KEYS_OPTION } from './constants';
import {
  convertValueToUnit,
  formatToolTip,
  generateUnitByBaseUnit,
  transformData,
} from './unitConversion';
import {
  convertTimeDurationToStartAndEndTimeRange,
  formatObjectStorageUrl,
  humanizeLargeData,
  seriesDataFormatter,
} from './utils';

import type { CloudPulseResources } from '../shared/CloudPulseResourcesSelect';
import type {
  CloudPulseMetricsList,
  CloudPulseMetricsRequest,
  CloudPulseMetricsResponse,
  CloudPulseServiceType,
  DateTimeWithPreset,
  InferenceModel,
  TimeDuration,
  Widgets,
} from '@linode/api-v4';
import type { Theme } from '@mui/material';
import type { DataSet } from 'src/components/AreaChart/AreaChart';
import type { DataPlot } from 'src/components/chartTypes';
import type { MetricsDisplayRow } from 'src/components/LineGraph/MetricsDisplay';

export const isInferenceModelArray = (
  data: unknown
): data is InferenceModel[] =>
  Array.isArray(data) &&
  data.every(
    (model: unknown) =>
      typeof model === 'object' &&
      model !== null &&
      'id' in model &&
      typeof model.id === 'string' &&
      'label' in model &&
      typeof model.label === 'string'
  );

export interface LabelNameOptionsProps {
  /**
   * array of group by fields
   */
  groupBy?: string[];
  /**
   * Boolean to check if metric name should be hidden
   */
  hideMetricName?: boolean;

  /**
   * label for the graph title
   */
  label: string;

  /**
   * key-value to generate dimension name
   */
  metric: { [label: string]: string };

  /**
   * label for the current metric
   */
  metricLabel?: string;

  /**
   * The inference models to be used for the current metric
   */
  models: InferenceModel[];

  /**
   * list of CloudPulseResources available
   */
  resources: CloudPulseResources[];

  /**
   * service type of the data
   */
  serviceType: CloudPulseServiceType;

  /**
   * unit of the data
   */
  unit: string;
}

interface GraphDataOptionsProps {
  /**
   * array of group by fields
   */
  groupBy?: string[];
  /**
   * The units for which to apply humanization
   */
  humanizableUnits?: string[];
  /**
   * label for the graph title
   */
  label: string;

  /**
   * label for the current metric
   */
  metricLabel?: string;

  /**
   * data that will be displayed on graph
   */
  metricsList: CloudPulseMetricsResponse | undefined;

  /**
   * The inference models to be used for the graph data
   */
  models: InferenceModel[];

  /**
   * list of CloudPulse resources
   */
  resources: CloudPulseResources[];

  /**
   * service type of the data
   */
  serviceType: CloudPulseServiceType;

  /**
   * status returned from react query ( pending | error | success)
   */
  status: 'error' | 'pending' | 'success';

  /**
   * unit of the data
   */
  unit: string;
}

interface MetricRequestProps {
  /**
   * time duration for the metrics data
   */
  duration: DateTimeWithPreset;

  /**
   * entity ids selected by user
   */
  entityIds: string[];

  groupBy?: string[];

  /**
   * selected linode region for the widget
   */
  linodeRegion?: string;

  /**
   * selected region for the widget
   */
  region?: string;

  /**
   * list of CloudPulse resources available
   */
  resources: CloudPulseResources[];

  /**
   * service type of the widget
   */
  serviceType: CloudPulseServiceType;

  /**
   * widget filters for metrics data
   */
  widget: Widgets;
}

export interface DimensionNameProperties {
  /**
   * array of group by fields
   */
  groupBy?: string[];
  /**
   * Boolean to check if metric name should be hidden
   */
  hideMetricName?: boolean;
  /**
   * models for inference
   */
  inferenceModels?: InferenceModel[];
  /**
   * metric key-value to generate dimension name
   */
  metric: { [label: string]: string };

  /**
   * label for the current metric
   */
  metricLabel?: string;

  /**
   * resources list of CloudPulseResources available
   */
  resources: CloudPulseResources[];

  /**
   * service type of the data
   */
  serviceType: CloudPulseServiceType;
}

interface GraphData {
  /**
   * array of area props to be shown on graph
   */
  areas: DataPlot[];

  /**
   * plots to be shown of each dimension
   */
  dimensions: DataSet[];

  /**
   * legends rows available for each dimension
   */
  legendRowsData: MetricsDisplayRow[];

  /**
   * maximum possible rolled up unit for the data
   */
  unit: string;
}

/**
 *
 * @returns parameters which will be necessary to populate graph & legends
 */
export const generateGraphData = (props: GraphDataOptionsProps): GraphData => {
  const {
    label,
    metricsList,
    resources,
    serviceType,
    status,
    unit,
    groupBy,
    metricLabel,
    humanizableUnits: humanizedUnits,
    models,
  } = props;
  const legendRowsData: MetricsDisplayRow[] = [];
  const dimension: { [timestamp: number]: { [label: string]: null | number } } =
    {};
  const areas: DataPlot[] = [];
  const colors = Object.values(Chart.Categorical);
  const isHumanizableUnit = humanizedUnits?.some(
    (unitElement) => unitElement.toLowerCase() === unit.toLowerCase()
  );

  // check whether to hide metric name or not based on the number of unique metric names
  const hideMetricName =
    new Set(metricsList?.data?.result?.map(({ metric }) => metric.metric_name))
      .size <= 1;

  if (status === 'success') {
    metricsList?.data?.result?.forEach(
      (graphData: CloudPulseMetricsList, index) => {
        if (!graphData) {
          return;
        }

        const transformedData = {
          metric: graphData.metric,
          values: transformData(graphData.values, unit),
        };
        const { end, start } = convertTimeDurationToStartAndEndTimeRange({
          unit: 'min',
          value: 30,
        }) || {
          end: transformedData.values[transformedData.values.length - 1][0],
          start: transformedData.values[0][0],
        };

        const labelOptions: LabelNameOptionsProps = {
          label,
          metric: transformedData.metric,
          resources,
          unit,
          hideMetricName,
          serviceType,
          groupBy,
          metricLabel,
          models,
        };
        const labelName = getLabelName(labelOptions);
        const data = seriesDataFormatter(transformedData.values, start, end);
        const color =
          labelName === 'Others' ? Chart.Neutral : colors[index % 22].Primary;
        areas.push({
          color,
          dataKey: labelName,
        });

        // map each label & its data point to its timestamp
        data.forEach((dataPoint) => {
          const timestamp = dataPoint[0];
          const value = dataPoint[1];
          dimension[timestamp] = {
            ...dimension[timestamp],
            [labelName]: value,
          };
        });

        const formattedData: number[][] = data.flatMap((dataPoint) => {
          if (dataPoint[1] !== null) {
            return [[dataPoint[0], dataPoint[1]]];
          }

          // Return empty array to filter out the null cases
          return [];
        });

        // construct a legend row with the dimension
        const legendRow: MetricsDisplayRow = {
          data: getMetrics(formattedData), // get the metrics for the dimension to be shown in legend using formatted data with null values filtered out
          format: isHumanizableUnit
            ? (value: number) => `${humanizeLargeData(value)} ${unit}` // we need to humanize count values in legend
            : (value: number) => formatToolTip(value, unit),
          legendColor: color,
          legendTitle: labelName,
        };
        legendRowsData.push(legendRow);
      }
    );
  }

  const maxUnit = generateMaxUnit(legendRowsData, unit);
  const dimensions = Object.entries(dimension)
    .map(([timestamp, resource]): DataSet => {
      const rolledUpData = Object.entries(resource).reduce(
        (oldValue, newValue) => {
          return {
            ...oldValue,
            [newValue[0]]:
              newValue[1] !== null
                ? convertValueToUnit(newValue[1], maxUnit)
                : null,
          };
        },
        {}
      );

      return { timestamp: Number(timestamp), ...rolledUpData };
    })
    .sort(
      (dimension1, dimension2) => dimension1.timestamp - dimension2.timestamp
    );
  return {
    areas,
    dimensions,
    legendRowsData: legendRowsData.sort(
      (a, _b) => (a.legendTitle?.toLowerCase() === 'others' ? 1 : -1) // legend row with title 'others' should be placed last
    ),
    unit: maxUnit,
  };
};

/**
 *
 * @param legendRowsData list of legend rows available for the metric
 * @param unit base unit of the values
 * @returns maximum possible rolled up unit based on the unit
 */
export const generateMaxUnit = (
  legendRowsData: MetricsDisplayRow[],
  unit: string
) => {
  const maxValue = Math.max(
    0,
    ...legendRowsData.map((row) => row?.data.max ?? 0)
  );

  return generateUnitByBaseUnit(maxValue, unit);
};

/**
 *
 * @returns a CloudPulseMetricRequest object to be passed as data to metric api call
 */
export const getCloudPulseMetricRequest = (
  props: MetricRequestProps
): CloudPulseMetricsRequest => {
  const {
    duration,
    entityIds,
    resources,
    widget,
    groupBy,
    linodeRegion,
    region,
    serviceType,
  } = props;
  const preset = duration.preset;
  const presetDuration = getTimeDurationFromPreset(preset);
  return {
    absolute_time_duration:
      presetDuration === undefined
        ? { end: duration.end, start: duration.start }
        : undefined,
    entity_ids: !entityIds.length
      ? undefined
      : getEntityIds(resources, entityIds, widget, serviceType),
    filters: undefined,
    group_by: !groupBy?.length ? undefined : groupBy,
    relative_time_duration: presetDuration,
    metrics: [
      {
        aggregate_function: widget.aggregate_function,
        name: widget.metric,
      },
    ],
    time_granularity:
      widget.time_granularity.unit === 'Auto'
        ? undefined
        : {
            unit: widget.time_granularity.unit,
            value: widget.time_granularity.value,
          },
    associated_entity_region: linodeRegion,
    entity_region: serviceType === 'objectstorage' ? region : undefined,
  };
};

/**
 *
 * @param resources list of CloudPulse resources
 * @param entityIds list of entity ids
 * @param widget widget
 * @returns transformed entity ids
 */
export const getEntityIds = (
  resources: CloudPulseResources[],
  entityIds: string[],
  widget: Widgets,
  serviceType: CloudPulseServiceType
) => {
  if (serviceType === 'objectstorage') {
    return entityIds;
  }
  // The pinned All API Keys option is sent as a literal and must not go
  // through parseInt (which would yield NaN).
  if (entityIds.includes(ALL_API_KEYS_OPTION.id)) {
    return [ALL_API_KEYS_OPTION.id];
  }
  return resources
    ? entityIds.map((id) => parseInt(id, 10))
    : widget.entity_ids.map((id) => parseInt(id, 10));
};

/**
 *
 * @returns generated label name for graph dimension
 */
export const getLabelName = (props: LabelNameOptionsProps): string => {
  const {
    label,
    metric,
    resources,
    unit,
    hideMetricName = false,
    serviceType,
    groupBy,
    metricLabel,
    models,
  } = props;
  // aggregated metric, where metric keys will be 0
  if (!Object.keys(metric).length) {
    // in this case return widget label and unit
    return `${label} (${unit})`;
  }

  return getDimensionName({
    metric,
    resources,
    hideMetricName,
    serviceType,
    groupBy,
    metricLabel,
    inferenceModels: models,
  });
};

/**
 *
 * @returns generated dimension name based on resources
 */
// ... existing code ...
export const getDimensionName = (props: DimensionNameProperties): string => {
  const {
    metric,
    resources,
    hideMetricName = false,
    serviceType,
    groupBy = [],
    metricLabel = '',
    inferenceModels = [],
  } = props;
  const labels: string[] = new Array(groupBy.length).fill('');
  Object.entries(metric).forEach(([key, value]) => {
    if (key === 'entity_id') {
      const resourceName = mapResourceIdToName(value, resources);
      const index = groupBy.indexOf(key);
      const formattedName =
        serviceType === 'objectstorage'
          ? formatObjectStorageUrl(resourceName)
          : resourceName;

      if (index !== -1) {
        labels[index] = formattedName;
      } else {
        labels.push(formattedName);
      }
      return;
    }

    if (key === 'linode_id') {
      let linodeLabel = value;
      if (serviceType === 'firewall') {
        linodeLabel =
          resources.find((resource) => resource.entities?.[value] !== undefined)
            ?.entities?.[value] ?? linodeLabel;
      }
      if (serviceType === 'blockstorage') {
        linodeLabel =
          resources.find((resource) => resource.volumeLinodeId === value)
            ?.volumeLinodeLabel ?? linodeLabel;
      }
      const index = groupBy.indexOf('linode_id');
      if (index !== -1) {
        labels[index] = linodeLabel;
      } else {
        labels.push(linodeLabel);
      }
      return;
    }

    if (serviceType === 'inference' && key === 'model_id') {
      const model = inferenceModels.find((m) => m.id === value);
      const modelLabel = model?.label ?? value;
      const index = groupBy.indexOf('model_id');
      if (index !== -1) {
        labels[index] = modelLabel;
      } else {
        labels.push(modelLabel);
      }
      return;
    }

    if (key === 'nodebalancer_id') {
      const nodebalancerLabel =
        resources.find((resource) => resource.entities?.[value] !== undefined)
          ?.entities?.[value] ?? value;
      const index = groupBy.indexOf('nodebalancer_id');
      if (index !== -1) {
        labels[index] = nodebalancerLabel;
      } else {
        labels.push(nodebalancerLabel);
      }
      return;
    }

    if (key === 'metric_name' && hideMetricName) {
      return;
    }

    const dimensionValue =
      DIMENSION_TRANSFORM_CONFIG[serviceType]?.[key]?.(value) ?? value ?? '';
    const index = groupBy.indexOf(key);
    if (index !== -1) {
      labels[index] = dimensionValue;
    } else {
      labels.push(dimensionValue);
    }
  });
  const label = labels.filter(Boolean).join(' | ');
  return label || metricLabel;
};

/**
 *
 * @param id resource id that should be searched in resources list
 * @param resources list of CloudPulseResources available
 * @returns resource label if id is found, the id if label is not found, and fall back on an empty string with an undefined id
 */
export const mapResourceIdToName = (
  id: string | undefined,
  resources: CloudPulseResources[]
): string => {
  const resourcesObj = resources.find(
    (resourceObj) => String(resourceObj.id) === id
  );
  return resourcesObj?.label ?? id ?? '';
};

/**
 *
 * @param theme mui theme
 * @returns The style needed for widget level autocomplete filters
 */
export const getAutocompleteWidgetStyles = (theme: Theme) => ({
  '&& .MuiFormControl-root': {
    minWidth: '90px',
    [theme.breakpoints.down('sm')]: {
      width: '100%', // 100% width for xs and small screens
    },
    width: '90px',
  },
});

/**
 *
 * @param preset preset for time duration to get the corresponding time duration object
 * @returns time duration object for the label
 */
export const getTimeDurationFromPreset = (
  preset?: string
): TimeDuration | undefined => {
  switch (preset) {
    case DateTimeRangePicker.PRESET_LABELS.LAST_7_DAYS:
      return { unit: 'days', value: 7 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_12_HOURS:
      return { unit: 'hr', value: 12 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_30_DAYS:
      return { unit: 'days', value: 30 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_30_MINUTES:
      return { unit: 'min', value: 30 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_DAY:
      return { unit: 'days', value: 1 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_HOUR:
      return { unit: 'hr', value: 1 };
    case DateTimeRangePicker.PRESET_LABELS.LAST_MONTH:
    case DateTimeRangePicker.PRESET_LABELS.RESET:
    case DateTimeRangePicker.PRESET_LABELS.THIS_MONTH:
      // These presets use absolute_time_duration instead of relative_time_duration
      return undefined;
    default:
      return undefined;
  }
};
