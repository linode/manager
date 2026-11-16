import { roundTo } from '@akamai/compute-ui-core/formatting';
import { useAccount, useRegionsQuery } from '@linode/queries';
import { isFeatureEnabledV2 } from '@linode/utilities';
import React from 'react';

import { convertData } from 'src/features/Longview/shared/formatters';
import { useFlags } from 'src/hooks/useFlags';

import { valueFieldConfig } from '../Alerts/CreateAlert/Criteria/DimensionFilterValue/constants';
import { getOperatorGroup } from '../Alerts/CreateAlert/Criteria/DimensionFilterValue/utils';
import {
  INTERFACE_ID,
  INTERFACE_IDS_CONSECUTIVE_COMMAS_ERROR_MESSAGE,
  INTERFACE_IDS_ERROR_MESSAGE,
  INTERFACE_IDS_LEADING_COMMA_ERROR_MESSAGE,
  INTERFACE_IDS_LIMIT_ERROR_MESSAGE,
  PORT,
  PORTS_CONSECUTIVE_COMMAS_ERROR_MESSAGE,
  PORTS_ERROR_MESSAGE,
  PORTS_LEADING_COMMA_ERROR_MESSAGE,
  PORTS_LEADING_ZERO_ERROR_MESSAGE,
  PORTS_LIMIT_ERROR_MESSAGE,
  PORTS_RANGE_ERROR_MESSAGE,
  STATUS_CODE,
  STATUS_CODE_CONSECUTIVE_COMMAS_ERROR_MESSAGE,
  STATUS_CODE_ERROR_MESSAGE,
  STATUS_CODE_LEADING_COMMA_ERROR_MESSAGE,
  STATUS_CODE_LIMIT_ERROR_MESSAGE,
} from './constants';

import type { FetchOptions } from '../Alerts/CreateAlert/Criteria/DimensionFilterValue/constants';
import type { CloudPulseResources } from '../shared/CloudPulseResourcesSelect';
import type { AssociatedEntityType } from '../shared/types';
import type { MetricsDimensionFilter } from '../Widget/components/DimensionFilters/types';
import type {
  Alert,
  APIError,
  Capabilities,
  CloudPulseAlertsPayload,
  CloudPulseServiceType,
  Dashboard,
  Dimension,
  Entities,
  Firewall,
  FirewallDeviceEntity,
  KubernetesCluster,
  MonitoringCapabilities,
  ObjectStorageBucket,
  ResourcePage,
  Service,
  ServiceTypesList,
  TimeDuration,
  Widgets,
} from '@linode/api-v4';
import type { UseQueryResult } from '@tanstack/react-query';
import type { DataPlot } from 'src/components/chartTypes';
import type { AclpServices } from 'src/featureFlags';
import type {
  StatWithDummyPoint,
  WithStartAndEnd,
} from 'src/features/Longview/request.types';

interface AclpSupportedRegionProps {
  /**
   * The capability to check ('Linodes', 'NodeBalancers', etc)
   */
  capability: Capabilities;
  /**
   * Region ID to check
   */
  regionId: string | undefined;
  /**
   * The type of monitoring capability to check
   */
  type: keyof MonitoringCapabilities;
}

interface FilterProps {
  /**
   * The dimension filters to be validated
   */
  dimensionFilters: MetricsDimensionFilter[] | undefined;
  /**
   * The dimension options associated with the metric
   */
  dimensions: Dimension[];
  /**
   * The fetch options for linodes
   */
  linodes: FetchOptions;
  /**
   * The fetch options for vpcs
   */
  vpcs: FetchOptions;
}

/**
 *
 * @returns an object that contains boolean property to check whether aclp is enabled or not
 */
export const useIsACLPEnabled = (): {
  isACLPEnabled: boolean;
} => {
  const { data: account } = useAccount();
  const flags = useFlags();

  if (!flags) {
    return { isACLPEnabled: false };
  }

  const isACLPEnabled =
    (flags.aclp?.enabled && flags.aclp?.bypassAccountCapabilities) ||
    isFeatureEnabledV2(
      'Akamai Cloud Pulse',
      Boolean(flags.aclp?.enabled),
      account?.capabilities ?? []
    );

  return { isACLPEnabled };
};

/** Stable empty map used as the default when no alertEntityMap is provided.
 * Module-level so the reference never changes, preventing render loops. */
const EMPTY_ALERT_ENTITY_MAP: Map<number, string[]> = new Map();

/**
 * @param alerts List of alerts to be displayed
 * @param entityId Id of the selected entity
 * @param alertEntityMap Map of alertId to entity IDs, fetched by the parent via useAllEntitiesByAlertsQuery
 * @returns enabledAlerts, setEnabledAlerts, hasUnsavedChanges, initialState, resetToInitialState
 */
export const useContextualAlertsState = (
  alerts: Alert[],
  entityId?: string,
  alertEntityMap?: Map<number, string[]>
) => {
  const map = React.useMemo(
    () => alertEntityMap ?? EMPTY_ALERT_ENTITY_MAP,
    [alertEntityMap]
  );

  const calculateInitialState = React.useCallback(
    (alerts: Alert[], entityId?: string): CloudPulseAlertsPayload => {
      const initialStates: CloudPulseAlertsPayload = {
        system_alerts: [],
        user_alerts: [],
      };

      for (const alert of alerts) {
        const entityIds = map.get(alert.id) ?? [];
        const shouldInclude = entityId ? entityIds.includes(entityId) : false;

        if (shouldInclude) {
          const key = alert.type === 'system' ? 'system_alerts' : 'user_alerts';
          if (!initialStates[key]) {
            initialStates[key] = [];
          }
          initialStates[key].push(alert.id);
        }
      }

      return initialStates;
    },
    [map]
  );

  const initialState = React.useMemo(
    () => calculateInitialState(alerts, entityId),
    [alerts, entityId, calculateInitialState]
  );

  /**
   * Lazy initialize → avoids re-init on every render
   */
  const [enabledAlerts, setEnabledAlerts] =
    React.useState<CloudPulseAlertsPayload>(() => initialState);

  /**
   * Controlled sync (NO infinite loop)
   */
  const prevInitialRef = React.useRef(initialState);

  React.useEffect(() => {
    const prev = prevInitialRef.current;

    const hasChanged =
      !arraysEqual(prev.system_alerts, initialState.system_alerts) ||
      !arraysEqual(prev.user_alerts, initialState.user_alerts);

    if (hasChanged) {
      setEnabledAlerts(initialState);
      prevInitialRef.current = initialState;
    }
  }, [initialState]);

  const resetToInitialState = React.useCallback(() => {
    setEnabledAlerts(initialState);
    prevInitialRef.current = initialState;
  }, [initialState]);

  const hasUnsavedChanges = React.useMemo(() => {
    return (
      !arraysEqual(enabledAlerts.system_alerts, initialState.system_alerts) ||
      !arraysEqual(enabledAlerts.user_alerts, initialState.user_alerts)
    );
  }, [enabledAlerts, initialState]);

  return {
    enabledAlerts,
    setEnabledAlerts,
    hasUnsavedChanges,
    initialState,
    resetToInitialState,
  };
};
/**
 *
 * @param nonFormattedString input string that is to be formatted with first letter of each word capital
 * @returns the formatted string for the @nonFormattedString
 */
export const convertStringToCamelCasesWithSpaces = (
  nonFormattedString: string
): string => {
  return nonFormattedString
    ?.split(' ')
    .map((text) => text.charAt(0).toUpperCase() + text.slice(1))
    .join(' ');
};

export const createObjectCopy = <T>(object: T): null | T => {
  if (!object) {
    return null;
  }
  try {
    return JSON.parse(JSON.stringify(object));
  } catch (e) {
    return null;
  }
};

/**
 *
 * @param timeDuration object according to which appropriate seconds values are calculated
 * @returns WithStartAndEnd object woth starting & ending second value for the @timeDuration
 */
export const convertTimeDurationToStartAndEndTimeRange = (
  timeDuration: TimeDuration
): WithStartAndEnd => {
  const nowInSeconds = Date.now() / 1000;

  const unitToSecondsMap: { [unit: string]: number } = {
    days: 86400,
    hr: 3600,
    min: 60,
  };

  const durationInSeconds =
    (unitToSecondsMap[timeDuration.unit] || 0) * timeDuration.value;

  return {
    end: nowInSeconds,
    start: nowInSeconds - durationInSeconds,
  };
};

/**
 *
 * @param data CloudPulseMetricData that has to be formatted
 * @param startTime start timestamp for the data
 * @param endTime end timestamp for the data
 * @returns formatted data based on the time range between @startTime & @endTime
 */
export const seriesDataFormatter = (
  data: [number, null | number][],
  startTime: number,
  endTime: number
): [number, null | number][] => {
  if (!data || data.length === 0) {
    return [];
  }

  const formattedArray: StatWithDummyPoint[] = data.map(([x, y]) => ({
    x: Number(x),
    y: y !== null ? Number(y) : null,
  }));

  return convertData(formattedArray, startTime, endTime);
};

/**
 *
 * @param rawServiceTypes list of service types returned from api response
 * @param aclpServices list of services with their statuses
 * @returns enabled service types
 */
export const getEnabledServiceTypes = (
  rawServiceTypes: ServiceTypesList | undefined,
  aclpServices: Partial<AclpServices> | undefined
): CloudPulseServiceType[] => {
  if (rawServiceTypes === undefined || rawServiceTypes.data.length === 0) {
    return [];
  }
  // Return the service types that are enabled in the aclpServices flag
  return rawServiceTypes.data
    .filter(
      (obj: Service) =>
        aclpServices?.[obj.service_type]?.metrics?.enabled ?? false
    )
    .map((obj: Service) => obj.service_type);
};

/**
 *
 * @param queryResults queryResults received from useCloudPulseDashboardsQuery
 * @param serviceTypes list of service types available
 * @returns list of dashboards for all the service types & respective loading and error states
 */
export const getAllDashboards = (
  queryResults: UseQueryResult<ResourcePage<Dashboard>, APIError[]>[],
  serviceTypes: CloudPulseServiceType[]
) => {
  let error = '';
  let isLoading = false;
  const data: Dashboard[] = queryResults
    .filter((queryResult, index) => {
      if (queryResult.isError) {
        error += serviceTypes[index] + ' ,';
      }
      if (queryResult.isLoading) {
        isLoading = true;
      }
      return !queryResult.isLoading && !queryResult.isError;
    })
    .map((queryResult) => queryResult?.data?.data ?? [])
    .flat();
  return {
    data,
    error,
    isLoading,
  };
};

/**
 * Aggregates entity query results for multiple alerts into a consolidated map.
 * @param queryResults - Array of query results from useQueries for entity fetching
 * @param alerts - Array of alert objects with id, scope, and service_type
 * @returns Object containing alertEntityMap (Map of alert ID to entity IDs), isError, and isLoading flags
 */
export const getAllEntitiesByAlerts = (
  queryResults: UseQueryResult<Entities[], APIError[]>[],
  alerts: { id: number; scope: string; service_type: string }[]
) => {
  const alertEntityMap = new Map<number, string[]>();
  let isError = false;
  let isLoading = false;

  queryResults.forEach((result, index) => {
    const alert = alerts[index];
    if (result.isLoading) {
      isLoading = true;
    }
    if (result.isError) {
      isError = true;
      // On error: omit from map — alertEntityMap.get() will return undefined,
      // falling back to [] in useContextualAlertsState so the alert is not pre-checked.
      return;
    }
    if (result.data) {
      alertEntityMap.set(
        alert.id,
        result.data.map((e) => e.id)
      );
    }
  });

  return {
    alertEntityMap,
    isError,
    isLoading,
  };
};

/**
 * @param port
 * @returns error message string
 * @description Validates a single port and returns the error message
 */
export const isValidPort = (port: string): string | undefined => {
  if (port === '') {
    return undefined;
  }

  // Check for leading zeros
  if (port.startsWith('0') && port !== '0') {
    return PORTS_LEADING_ZERO_ERROR_MESSAGE;
  }

  const convertedPort = parseInt(port, 10);
  if (!(1 <= convertedPort && convertedPort <= 65535)) {
    return PORTS_RANGE_ERROR_MESSAGE;
  }

  return undefined;
};

/**
 * @param ports
 * @returns error message string
 * @description Validates a comma-separated list of ports and sets the error message
 */
export const arePortsValid = (ports: string): string | undefined => {
  if (ports === '') {
    return undefined;
  }

  if (ports.length > 100) {
    return PORTS_LIMIT_ERROR_MESSAGE;
  }
  if (ports.startsWith(',')) {
    return PORTS_LEADING_COMMA_ERROR_MESSAGE;
  }

  if (ports.includes(',,')) {
    return PORTS_CONSECUTIVE_COMMAS_ERROR_MESSAGE;
  }

  if (!/^[\d,]+$/.test(ports)) {
    return PORTS_ERROR_MESSAGE;
  }

  const portList = ports.split(',');

  for (const port of portList) {
    const result = isValidPort(port);
    if (result !== undefined) {
      return result;
    }
  }

  return undefined;
};

/**
 * @param interfaceIds
 * @returns error message string
 * @description Validates a comma-separated list of interface ids and sets the error message
 */
export const areValidInterfaceIds = (
  interfaceIds: string
): string | undefined => {
  if (interfaceIds === '') {
    return undefined;
  }

  if (interfaceIds.length > 100) {
    return INTERFACE_IDS_LIMIT_ERROR_MESSAGE;
  }

  if (interfaceIds.startsWith(',')) {
    return INTERFACE_IDS_LEADING_COMMA_ERROR_MESSAGE;
  }

  if (interfaceIds.includes(',,')) {
    return INTERFACE_IDS_CONSECUTIVE_COMMAS_ERROR_MESSAGE;
  }
  if (!/^[\d,]+$/.test(interfaceIds)) {
    return INTERFACE_IDS_ERROR_MESSAGE;
  }

  return undefined;
};

export const areValidStatusCodes = (
  statusCodes: string
): string | undefined => {
  if (statusCodes === '') {
    return undefined;
  }

  if (statusCodes.length > 100) {
    return STATUS_CODE_LIMIT_ERROR_MESSAGE;
  }
  if (statusCodes.startsWith(',')) {
    return STATUS_CODE_LEADING_COMMA_ERROR_MESSAGE;
  }

  if (statusCodes.includes(',,')) {
    return STATUS_CODE_CONSECUTIVE_COMMAS_ERROR_MESSAGE;
  }

  if (!/^[\d,]+$/.test(statusCodes)) {
    return STATUS_CODE_ERROR_MESSAGE;
  }

  return undefined;
};

/**
 * @param filterKey
 * @returns validation function for the filter key
 */
export const validationFunction: Record<
  string,
  (value: string) => string | undefined
> = {
  [PORT]: arePortsValid,
  [INTERFACE_ID]: areValidInterfaceIds,
  [STATUS_CODE]: areValidStatusCodes,
};

/**
 * Checks if the selected region is ACLP-supported for the given capability and type.
 * @param props Contains regionId, capability and type to check against the regions data.
 * @returns boolean indicating if the selected region is ACLP-supported for the given capability and type.
 */
export const useIsAclpSupportedRegion = (
  props: AclpSupportedRegionProps
): boolean => {
  const { regionId, capability, type } = props;

  const { data: regions } = useRegionsQuery();

  const region = regions?.find(({ id }) => id === regionId);

  return region?.monitors?.[type]?.includes(capability) ?? false;
};

/**
 * Checks if the given value is a valid number according to the specified config.
 * @param raw The value to validate
 * @param config Optional configuration object with min and max properties
 */
const isValueAValidNumber = (
  value: string,
  config: undefined | { max?: number; min?: number }
): boolean => {
  const trimmed = value.trim();
  if (trimmed === '') return false;
  // try to parse as finite number
  const num = Number(trimmed);
  if (!Number.isFinite(num)) return false;

  // If min/max are integers (or present) enforce range.
  if (config?.min !== undefined && num < config.min) return false;
  if (config?.max !== undefined && num > config.max) return false;

  // If min/max are integers and config min/max are integers, it likely expects integer inputs
  // (e.g. ports, ids). We'll enforce integer if both min and max are integer values.
  if (
    config &&
    Number.isInteger(config.min ?? 0) &&
    Number.isInteger(config.max ?? 0)
  ) {
    // If both min and max exist and are integers, require the input be integer.
    // If only one exists and it's an integer, still reasonable to require integer.
    if (!Number.isInteger(num)) return false;
  }

  return true;
};

/**
 * @param filter The filter associated with the metric
 * @param options The dimension options associated with the metric
 * @returns boolean
 */
export const isValidFilter = (
  filter: MetricsDimensionFilter,
  options: Dimension[]
): boolean => {
  if (!filter.operator || !filter.dimension_label || !filter.value)
    return false;

  const operator = filter.operator;
  const operatorGroup = getOperatorGroup(operator);

  if (!operatorGroup.includes(operator)) return false;

  const dimension = options.find(
    ({ dimension_label: dimensionLabel }) =>
      dimensionLabel === filter.dimension_label
  );
  if (!dimension) return false;

  const dimensionConfig =
    valueFieldConfig[filter.dimension_label] ??
    valueFieldConfig[
      !dimension.values || dimension.values.length === 0 ? 'emptyValue' : '*'
    ];

  const dimensionFieldConfig = dimensionConfig[operatorGroup];

  if (
    dimensionFieldConfig.type === 'textfield' &&
    dimensionFieldConfig.inputType === 'number'
  ) {
    return isValueAValidNumber(
      String(filter.value ?? ''),
      dimensionFieldConfig
    );
  } else if (dimensionFieldConfig.type === 'textfield') {
    return true;
  }

  const validValues = new Set(dimension.values);
  return (filter.value ?? '')
    .split(',')
    .every((value) => validValues.has(value));
};

/**
 * @param linodes The list of linode according to the supported regions
 * @param vpcs The list of vpcs according to the supported regions
 * @param dimensionFilters The array of dimension filters selected
 * @returns The filtered dimension filter based on the selections
 */
export const getFilteredDimensions = (
  filterProps: FilterProps
): MetricsDimensionFilter[] => {
  const { dimensions, linodes, vpcs, dimensionFilters } = filterProps;

  const mergedDimensions = dimensions.map((dim) =>
    dim.dimension_label === 'linode_id'
      ? { ...dim, values: linodes.values.map((lin) => lin.value) }
      : dim.dimension_label === 'vpc_subnet_id'
        ? { ...dim, values: vpcs.values.map((vpc) => vpc.value) }
        : dim
  );
  return dimensionFilters?.length
    ? dimensionFilters.filter((filter) =>
        isValidFilter(filter, mergedDimensions ?? [])
      )
    : [];
};

/**
 *
 * @param resources Firewall resources
 * @param entityType Associated entity type
 * @returns Filtered firewall resources based on the associated entity type
 */
export const filterFirewallResources = (
  resources: Firewall[],
  entityType: AssociatedEntityType
) => {
  return resources.filter((resource) =>
    resource.entities.some((entity: FirewallDeviceEntity) => {
      // If the entity type is linode_interface, it should be associated with a linode and have a parent entity label
      if (
        entity.type === 'linode_interface' &&
        entityType === 'linode' &&
        entity.parent_entity?.label
      ) {
        return true;
      }
      return entity.label && entity.type === entityType;
    })
  );
};

/**
 * @param clusters The list of kubernetes clusters
 * @returns The filtered kubernetes clusters based on the tier
 */
export const filterKubernetesClusters = (
  clusters: KubernetesCluster[]
): KubernetesCluster[] => {
  return clusters
    .filter(({ tier }) => tier === 'enterprise')
    .sort((a, b) => a.label.localeCompare(b.label));
};

/**
 * @param buckets The list of buckets
 * @returns The valid sorted endpoints
 */
export const getValidSortedEndpoints = (
  buckets: ObjectStorageBucket[] | undefined
): CloudPulseResources[] => {
  if (!buckets) return [];

  const visitedEndpoints = new Set<string>();
  const uniqueEndpoints: CloudPulseResources[] = [];

  buckets.forEach(({ s3_endpoint: s3Endpoint, region }) => {
    if (s3Endpoint && region && !visitedEndpoints.has(s3Endpoint)) {
      visitedEndpoints.add(s3Endpoint);
      uniqueEndpoints.push({ id: s3Endpoint, label: s3Endpoint, region });
    }
  });

  uniqueEndpoints.sort((a, b) => a.label.localeCompare(b.label));
  return uniqueEndpoints;
};

/**
 * @param obj1 The first object to be compared
 * @param obj2 The second object to be compared
 * @returns True if, both are equal else false
 */
export const deepEqual = <T>(obj1: T, obj2: T): boolean => {
  if (obj1 === obj2) {
    return true; // Identical references or values
  }

  // If either is null or undefined, or they are not of object type, return false
  if (
    obj1 === null ||
    obj2 === null ||
    typeof obj1 !== 'object' ||
    typeof obj2 !== 'object'
  ) {
    return false;
  }

  // Handle array comparison separately
  if (Array.isArray(obj1) && Array.isArray(obj2)) {
    return compareArrays(obj1, obj2);
  }

  // Ensure both objects have the same number of keys
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) {
    return false;
  }

  // Recursively check each key
  for (const key of keys1) {
    if (!(key in obj2)) {
      return false;
    }
    // Recursive deep equal check
    if (!deepEqual((obj1 as any)[key], (obj2 as any)[key])) {
      return false;
    }
  }

  return true;
};

/**
 * @param arr1 Array for comparison
 * @param arr2 Array for comparison
 * @returns True if, both the arrays are equal, else false
 */
export const compareArrays = <T>(arr1: T[], arr2: T[]): boolean => {
  if (arr1.length !== arr2.length) {
    return false;
  }

  for (let i = 0; i < arr1.length; i++) {
    if (!deepEqual(arr1[i], arr2[i])) {
      return false;
    }
  }

  return true;
};

/**
 * Checks if two arrays are equal, ignores the order of the elements
 * @param a The first array
 * @param b The second array
 * @returns True if the arrays are equal, false otherwise
 */
export const arraysEqual = (
  a: number[] | undefined,
  b: number[] | undefined
) => {
  if (a === undefined && b === undefined) return true;
  if (a === undefined || b === undefined) return false;
  if (a.length !== b.length) return false;

  return compareArrays(
    [...a].sort((x, y) => x - y),
    [...b].sort((x, y) => x - y)
  );
};

/**
 * @param value The numeric value to humanize
 * @returns The humanized string representation of the value
 */
export const humanizeLargeData = (value: number) => {
  if (value >= 1000000000000) {
    return +(value / 1000000000000).toFixed(1) + 'T';
  }
  if (value >= 1000000000) {
    return +(value / 1000000000).toFixed(1) + 'B';
  }
  if (value >= 1000000) {
    return +(value / 1000000).toFixed(1) + 'M';
  }
  if (value >= 100000) {
    return +(value / 1000).toFixed(0) + 'K';
  }
  if (value >= 1000) {
    return +(value / 1000).toFixed(1) + 'K';
  }
  return `${roundTo(value, 2)}`;
};

/**
 * Formats an object storage URL by removing the domain suffix and wrapping the region in brackets.
 * @param url The object storage URL (e.g., 'xyz123.yuhh.us-ord.linodeobjects.com')
 * @returns The formatted URL (e.g., 'xyz123.yuhh[us-ord]')
 * @example
 * formatObjectStorageUrl('xyz123.yuhh.us-ord.linodeobjects.com') // Returns: 'xyz123.yuhh[us-ord]'
 * formatObjectStorageUrl('xzz12.yuh.hhh.us-iad.linodeobjects.com') // Returns: 'xzz12.yuh.hhh[us-iad]'
 */
export const formatObjectStorageUrl = (url: string): string => {
  const parts = url.split('.');

  // Need at least 3 parts for a valid object storage URL
  // e.g., 'bucket.region.linodeobjects.com' has 4 parts minimum
  if (parts.length < 4) {
    return url; // Return original if format doesn't match
  }

  // Remove 'linodeobjects' and 'com' from the end
  const withoutDomain = parts.slice(0, -2);

  if (withoutDomain.length === 0) {
    return url; // Return original if nothing left after removing domain
  }

  // Get the region (last part after removing domain)
  const region = withoutDomain[withoutDomain.length - 1];

  if (!region) {
    return url; // Return original if no region found
  }

  // Get everything before the region
  const prefix = withoutDomain.slice(0, -1).join('.');

  // If there's no prefix, send original URL
  if (!prefix) {
    return url;
  }

  // Combine prefix and region in brackets
  return `${prefix}[${region}]`;
};

/**
 * @param array The dataplot containing the areas to be plotted
 * @returns The array with others dimension first, if it exists
 */
export const moveOthersToFirst = (array: DataPlot[]): DataPlot[] => {
  const othersIndex = array.findIndex((item) => item.dataKey === 'Others');
  if (othersIndex === -1) return array;

  const othersItem = array.splice(othersIndex, 1)[0];
  array.unshift(othersItem);
  return array;
};

/**
 * @param array The dataplot containing the areas to be plotted
 * @returns The array with others dimension last, if it exists
 */
export const moveOthersToLast = (array: DataPlot[]): DataPlot[] => {
  const othersIndex = array.findIndex((item) => item.dataKey === 'Others');
  if (othersIndex === -1) return array;

  const othersItem = array.splice(othersIndex, 1)[0];
  array.push(othersItem);
  return array;
};

/**
 * @param chartType The chart type of the widget
 * @param areas The dataplot containing the areas to be plotted
 * @returns The areas reordered so the 'Others' dimension sits at the bottom of the stack for the given chart type
 */
export const getOrderedAreas = (
  chartType: Widgets['chart_type'],
  areas: DataPlot[]
): DataPlot[] => {
  if (chartType === 'stacked-bar') {
    return moveOthersToFirst(areas); // moving to first position, places the others at the bottom for stacked bar
  }
  if (chartType === 'bar') {
    return moveOthersToLast(areas); // for normal bar chart, we need place others at the end
  }
  return areas; // for area and line charts this is not a problem
};
