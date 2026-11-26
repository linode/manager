import {
  type Alert,
  type AlertDefinitionMetricCriteria,
  type AlertDefinitionType,
  type APIError,
  capabilityServiceTypeMapping,
  type ChannelType,
  type CloudPulseServiceType,
  type EditAlertPayloadWithService,
  type NotificationChannel,
  type Region,
  type ServiceTypesList,
} from '@linode/api-v4';
import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { array, object, string } from 'yup';

import { filterFirewallResources } from '../../Utils/utils';
import {
  aggregationTypeMap,
  channelTypeOptions,
  CLONE_ALERT_NAME_SUFFIX,
  metricOperatorTypeMap,
} from '../constants';

import type { CloudPulseResources } from '../../shared/CloudPulseResourcesSelect';
import type { AssociatedEntityType } from '../../shared/types';
import type { AlertRegion } from '../AlertRegions/DisplayAlertRegions';
import type { AlertDimensionsProp } from '../AlertsDetail/DisplayAlertDetailChips';
import type { Item } from '../constants';
import type { CreateAlertDefinitionForm } from '../CreateAlert/types';
import type {
  ApiKey,
  Firewall,
  Linode,
  MonitoringCapabilities,
  NotificationChannelAlerts,
} from '@linode/api-v4';
import type { Theme } from '@mui/material';
import type {
  AclpAlertServiceTypeConfig,
  AclpServices,
} from 'src/featureFlags';
import type { ObjectSchema } from 'yup';

interface AlertChipBorderProps {
  /**
   * The radius needed for the border
   */
  borderRadiusPxValue: string;
  /**
   * The index of the chip
   */
  index: number;
  /**
   * The total length of the chips to be build
   */
  length: number;

  /**
   * Indicates Whether to merge the chips into single or keep it individually
   */
  mergeChips: boolean | undefined;
}

export interface ProcessedCriteria {
  /**
   * Label for the metric criteria
   */
  label: string;
  /**
   * Aggregation type for the metric criteria
   */
  metricAggregationType: string;
  /**
   * Comparison operator for the metric criteria
   */
  metricOperator: string;
  /**
   * Threshold value for the metric criteria
   */
  threshold: number;
  /**
   * Unit for the threshold value
   */
  unit: string;
}

export interface AlertValidationSchemaProps {
  /**
   * The config that holds the maxResourceSelection count per service type like linode, dbaas etc.,
   */
  aclpAlertServiceTypeConfig: AclpAlertServiceTypeConfig[];

  /**
   * The base schema which needs to be enhanced with the entity_ids validation
   */
  baseSchema: ObjectSchema<CreateAlertDefinitionForm>;

  /**
   * The service type that is linked with alert and for which the validation schema needs to be built
   */
  serviceTypeObj: CloudPulseServiceType | null;
}
interface HandleMultipleErrorProps<T extends FieldValues> {
  /**
   *  A mapping of API error field names to form field paths. Use this to redirect API errors
   *  to specific form fields. For example, if the API returns an error for "user.name" but
   *  your form field is called "fullName", you would map "user" to "fullName".
   */
  errorFieldMap: Record<string, FieldPath<T>>;
  /**
   * List of errors returned from the API
   */
  errors: APIError[];
  /**
   * Separator for multiple errors on fields that are rendered explicitly. Ex : Usage in @AlertListNoticeMessages component
   */
  multiLineErrorSeparator: string;
  /**
   * React Hook Form's setError function to register errors with the form
   */
  setError: UseFormSetError<T>;
  /**
   * Separator for multiple errors on fields that are rendered by the component. Ex: errorText prop in Autocomplete, TextField component
   */
  singleLineErrorSeparator: string;
}

interface FilterRegionProps {
  /**
   * The list of regions
   */
  regions?: Region[];
  /**
   * The list of resources
   */
  resources?: CloudPulseResources[];
  /**
   * The selected region ids
   */
  selectedRegions: string[];
  /**
   * The service type for which the regions are being filtered
   */
  serviceType: CloudPulseServiceType | null;
}

interface SupportedRegionsProps {
  /**
   * The list of regions
   */
  regions?: Region[];
  /**
   * The list of resources
   */
  resources?: CloudPulseResources[];
  /**
   * The service type for which the regions are being filtered
   */
  serviceType: CloudPulseServiceType | null;
}

interface FilterAlertsProps {
  /**
   * The list of alerts to be filtered
   */
  alerts: Alert[] | undefined;
  /**
   * The region ID to filter the alerts
   */
  regionId?: string;
  /**
   * The search text to filter the alerts
   */
  searchText: string;
  /**
   * The selected alert type to filter the alerts
   */
  selectedType: AlertDefinitionType | undefined;
}

/**
 * @param serviceType Service type for which the label needs to be displayed
 * @param serviceTypeList List of available service types in Cloud Pulse
 * @returns The label for the given service type from available service types
 */
export const getServiceTypeLabel = (
  serviceType: CloudPulseServiceType,
  serviceTypeList: ServiceTypesList | undefined
) => {
  if (!serviceTypeList) {
    return serviceType;
  }

  return (
    serviceTypeList.data.find(
      ({ service_type: serviceTypeObj }) => serviceTypeObj === serviceType
    )?.label || serviceType
  );
};

/**
 * @param theme MUI theme object
 * @returns The style object for the box used in alert details page
 */
export const getAlertBoxStyles = (theme: Theme) => ({
  backgroundColor: theme.tokens.alias.Background.Neutral,
  padding: theme.spacing(3),
});
/**
 * Converts seconds into a human-readable minutes and seconds format.
 * @param seconds The seconds that need to be converted into minutes.
 * @returns A string representing the time in minutes and seconds.
 */
export const convertSecondsToMinutes = (seconds: number): string => {
  if (seconds <= 0) {
    return '0 minutes';
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const minuteString =
    minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : '';
  const secondString =
    remainingSeconds > 0
      ? `${remainingSeconds} ${remainingSeconds === 1 ? 'second' : 'seconds'}`
      : '';
  return [minuteString, secondString].filter(Boolean).join(' and ');
};
/**
 * @param props The props/parameters needed to determine the alert chip's border
 * @returns The border radius to be applied on chips based on the parameters
 */
export const getAlertChipBorderRadius = (
  props: AlertChipBorderProps
): string => {
  const { borderRadiusPxValue, index, length, mergeChips } = props;
  if (!mergeChips || length === 1) {
    return borderRadiusPxValue;
  }
  if (index === 0) {
    return `${borderRadiusPxValue} 0 0 ${borderRadiusPxValue}`;
  }
  if (index === length - 1) {
    return `0 ${borderRadiusPxValue} ${borderRadiusPxValue} 0`;
  }
  return '0';
};

/**
 * @param value The notification channel object for which we need to display the chips
 * @returns The label and the values that needs to be displayed based on channel type
 */
export const getChipLabels = (
  value: NotificationChannel
): AlertDimensionsProp => {
  if (value.channel_type === 'email') {
    const recipients =
      value.details.email.recipient_type === 'user'
        ? value.details.email.usernames
        : [value.details.email.recipient_type];

    return {
      label: 'To',
      values: recipients,
    };
  } else if (value.channel_type === 'slack') {
    return {
      label: 'Slack Webhook URL',
      values: [value.details.slack.slack_webhook_url ?? ''],
    };
  } else if (value.channel_type === 'pagerduty') {
    return {
      label: 'Service API Key',
      values: [value.details.pagerduty.service_api_key ?? ''],
    };
  } else {
    return {
      label: 'Endpoint URL',
      values: [value.details.webhook.endpoint_url ?? ''],
    };
  }
};

/**
 *
 * @param alerts list of alerts to be filtered
 * @param searchText text to be searched in alert name
 * @param selectedType selecte alert type
 * @param region region of the entity
 * @returns list of filtered alerts based on searchText, selectedType, and region
 */
export const filterAlerts = (props: FilterAlertsProps): Alert[] => {
  const { alerts, regionId, searchText, selectedType } = props;
  return (
    alerts?.filter(({ label, status, type, scope, regions }) => {
      return (
        (status === 'enabled' ||
          status === 'provisioning' ||
          status === 'enabling') &&
        (!selectedType || type === selectedType) &&
        (!searchText ||
          label.toLowerCase().includes(searchText.toLowerCase())) &&
        (scope !== 'region' || (regionId && regions?.includes(regionId)))
      );
    }) ?? []
  );
};

/**
 *
 * @param alerts list of alerts
 * @returns list of unique alert types in the alerts list in the form of json object
 */
export const convertAlertsToTypeSet = (
  alerts: Alert[] | undefined
): { label: AlertDefinitionType }[] => {
  const types = new Set(alerts?.map(({ type }) => type) ?? []);

  return Array.from(types).reduce(
    (previousValue, type) => [...previousValue, { label: type }],
    []
  );
};

/**
 * Filters and maps the alert data to match the form structure.
 * @param alert The alert object to be mapped.
 * @param serviceType The service type for the alert.
 * @returns The formatted alert values suitable for the form.
 */
export const convertAlertDefinitionValues = (
  {
    alert_channels,
    description,
    id,
    label,
    rule_criteria,
    severity,
    tags,
    trigger_conditions,
    regions,
    group_by,
  }: Alert,
  serviceType: CloudPulseServiceType
): EditAlertPayloadWithService => {
  return {
    alertId: id,
    channel_ids: alert_channels.map((channel) => channel.id),
    description: description || undefined,
    entity_ids: undefined, // entity_ids are now fetched via useAllEntitiesByAlertIdQuery
    label,
    rule_criteria: {
      rules: rule_criteria.rules.map((rule) => ({
        aggregate_function: rule.aggregate_function,
        operator: rule.operator,
        metric: rule.metric,
        threshold: rule.threshold,
        dimension_filters:
          rule.dimension_filters?.map(({ label, ...filter }) => filter) ?? [],
      })),
    },
    serviceType,
    severity,
    tags,
    trigger_conditions,
    regions,
    group_by,
  };
};

/**
 *
 * @param criterias list of metric criterias to be processed
 * @returns list of metric criterias in processed form
 */
export const processMetricCriteria = (
  criterias: AlertDefinitionMetricCriteria[]
): ProcessedCriteria[] => {
  return criterias.map(
    ({ aggregate_function, label, operator, threshold, unit }) => {
      return {
        label,
        metricAggregationType: aggregationTypeMap[aggregate_function],
        metricOperator: metricOperatorTypeMap[operator],
        threshold,
        unit,
      };
    }
  );
};

/**
 * @param props The props required for the max selection count calculation
 * @param baseSchema The schema in which the entity id max validation will be added
 * @returns The updated schema with entity id max validation based on max selection count
 */
export const getSchemaWithEntityIdValidation = (
  props: AlertValidationSchemaProps
): ObjectSchema<CreateAlertDefinitionForm> => {
  const { aclpAlertServiceTypeConfig, baseSchema, serviceTypeObj } = props;

  if (!serviceTypeObj || !aclpAlertServiceTypeConfig?.length) {
    return baseSchema;
  }

  const maxSelectionCount = aclpAlertServiceTypeConfig.find(
    (config) => config && serviceTypeObj === config.serviceType
  )?.maxResourceSelectionCount;

  return maxSelectionCount
    ? baseSchema.concat(getEntityIdWithMax(maxSelectionCount))
    : baseSchema;
};

/**
 * @param maxSelectionCount The max selection count that needs to be applied for entity_id property
 * @returns The entity_ids prop with max validation based on the max selection count passed
 */
const getEntityIdWithMax = (maxSelectionCount: number) => {
  return object({
    entity_ids: array()
      .of(string().defined())
      .optional()
      .max(
        maxSelectionCount,
        `Changes can't be saved. Alert exceeds the ${maxSelectionCount} entity limit. Use the API to make changes.`
      ),
  });
};

/**
 * Handles multiple API errors and maps them to form fields, setting form errors appropriately.
 *
 * @param props @interface HandleMultipleErrorProps - Props required for the HandleMultiplError component
 *
 * @example
 * // Example usage:
 * const errors = [
 *   { field: "email", reason: "Email already exists" },
 *   { field: "password.length", reason: "Password is too short" }
 * ];
 *
 * // Map API field names to form field paths
 * const errorFieldMap = {
 *   "email": "userEmail" as FieldPath<RegisterForm>,
 *   "password": "userPassword" as FieldPath<RegisterForm>
 * };
 *
 * handleMultipleError(
 *   errors,
 *   errorFieldMap,
 *   " | ", // Multiline separator
 *   " ",   // Single line separator
 *   setError
 * );
 */
export const handleMultipleError = <T extends FieldValues>(
  props: HandleMultipleErrorProps<T>
) => {
  const {
    errorFieldMap,
    errors,
    multiLineErrorSeparator,
    setError,
    singleLineErrorSeparator,
  } = props;
  const errorMap: Map<FieldPath<T>, string> = new Map();

  for (const error of errors) {
    if (!error.field) {
      continue;
    }
    // Extract the root field name
    const errorField = error.field.split('.')[0];

    const errorFieldToSet: FieldPath<T> =
      errorFieldMap[errorField] ?? error.field;

    const formattedReason = error.reason.endsWith('.')
      ? error.reason
      : `${error.reason}.`;

    // Use different separators for multiline vs singleline error message fields
    const separator = errorFieldMap[errorField]
      ? multiLineErrorSeparator
      : singleLineErrorSeparator;

    // Avoid duplicate error messages and append new error with appropriate separator if field already has errors
    if (errorMap.has(errorFieldToSet)) {
      const existingMessage = errorMap.get(errorFieldToSet)!;
      if (!existingMessage.includes(formattedReason)) {
        errorMap.set(
          errorFieldToSet,
          `${existingMessage}${separator}${formattedReason}`
        );
      }
    } else {
      errorMap.set(errorFieldToSet, formattedReason);
    }

    setError(errorFieldToSet, { message: errorMap.get(errorFieldToSet) });
  }
};

/**
 *
 * @param props The props required to filter the regions
 * @returns The filtered regions based on the selected regions and resources
 */
export const getFilteredRegions = (props: FilterRegionProps): AlertRegion[] => {
  const { regions, resources, selectedRegions, serviceType } = props;

  const supportedRegionsFromResources = getSupportedRegions({
    regions,
    resources,
    serviceType,
  });

  // map region to its resources count
  const regionToResourceCount =
    resources?.reduce(
      (previous, { region }) => {
        if (!region) return previous;
        return {
          ...previous,
          [region]: (previous[region] ?? 0) + 1,
        };
      },
      {} as { [region: string]: number }
    ) ?? {};

  return supportedRegionsFromResources.map(({ label, id }) => {
    const data = { label, id };

    if (selectedRegions.includes(id)) {
      return {
        ...data,
        checked: true,
        count: regionToResourceCount[id] ?? 0,
      };
    }
    return {
      ...data,
      checked: false,
      count: regionToResourceCount[id] ?? 0,
    };
  });
};

/**
 *
 * @param props The props required to get the supported regions
 * @returns The filtered regions based on the supported and resources
 */
export const getSupportedRegions = (props: SupportedRegionsProps) => {
  const { serviceType, regions, resources } = props;

  const supportedRegions = filterRegionByServiceType(
    'alerts',
    regions,
    serviceType
  );

  return (
    supportedRegions?.filter(({ id }) =>
      resources?.some(({ region }) => region === id)
    ) ?? []
  );
};

/**
 * Filters regions based on service type and capability type
 * @param type The monitoring capability type to filter by (e.g., 'alerts', 'metrics')
 * @param regions The list of regions to filter
 * @param serviceType The service type to filter regions by
 * @returns Array of regions that support the specified service type and monitoring type
 */
export const filterRegionByServiceType = (
  type: keyof MonitoringCapabilities,
  regions?: Region[],
  serviceType?: CloudPulseServiceType | null
): Region[] => {
  if (!serviceType || !regions) return regions ?? [];
  const capability = capabilityServiceTypeMapping[serviceType];

  if (!capability) {
    return [];
  }
  return regions.filter((region) => {
    return region.monitors?.[type]?.includes(capability);
  });
};

/*
 * Converts seconds into a relevant format of minutes or hours to be displayed in the Autocomplete Options.
 * @param seconds The seconds that need to be converted into minutes or hours.
 * @returns A string representing the time in minutes or hours.
 */
export const convertSecondsToOptions = (seconds: number): string => {
  const minutes = seconds / 60;
  if (minutes < 60) {
    return `${minutes} min`;
  } else {
    const hours = minutes / 60;
    return `${hours} hr`;
  }
};

/**
 * Filters alerts based on the enabled services
 * @param allAlerts list of all alerts
 * @param aclpServices list of services with their statuses
 * @returns list of alerts from enabled services
 */
export const alertsFromEnabledServices = <
  T extends Alert | NotificationChannelAlerts,
>(
  allAlerts: T[] | undefined,
  aclpServices: Partial<AclpServices> | undefined
): T[] | undefined => {
  // Return the alerts whose service type is enabled in the aclpServices flag
  return allAlerts?.filter(
    (alert) => aclpServices?.[alert.service_type]?.alerts?.enabled ?? false
  );
};

/**
 * @param serviceType The service type
 * @param entityType The entity type
 * @returns The filter function for the service type and entity type if applicable
 */
export const getFilterFn = (
  serviceType?: CloudPulseServiceType | null,
  entityType?: AssociatedEntityType
) => {
  if (!serviceType) {
    return undefined;
  }
  if (serviceType === 'firewall' && entityType) {
    return (resources: Firewall[]) =>
      filterFirewallResources(resources, entityType);
  }
  if (serviceType === 'linode') {
    return (resources: Linode[]) => filterLinodeResources(resources);
  }
  if (serviceType === 'inference') {
    return (resources: ApiKey[]) => filterInferenceApiKeys(resources);
  }
  return undefined;
};

/**
 * @param apiKeys The list of inference API keys
 * @returns The API keys eligible for ACLP alerts, i.e. without Playground keys
 */
export const filterInferenceApiKeys = (apiKeys: ApiKey[]): ApiKey[] => {
  return apiKeys.filter(({ key_type }) => key_type !== 'playground');
};

/**
 * @param linodes The list of linodes
 * @returns The filtered list of linodes that have ACLP alerts
 */
export const filterLinodeResources = (linodes: Linode[]): Linode[] => {
  return linodes.filter(
    (linode) =>
      (linode.alerts.system_alerts?.length ?? 0) > 0 ||
      (linode.alerts.user_alerts?.length ?? 0) > 0
  );
};

/**
 * @param the label(name) of the alert
 * @returns the suffix added label of the alert name for the clone
 */
export const getClonedAlertLabel = (label: string) => {
  return `${label}${CLONE_ALERT_NAME_SUFFIX}`;
};

/**
 * Filters the selectable channel type options based on the
 * `aclpAlerting.notificationChannelTypes` feature flag.
 * Returns all options when the flag is undefined or empty,
 * preserving the current UI.
 */
export const getFilteredChannelTypeOptions = (
  supportedChannelTypes?: ChannelType[]
): Item<string, ChannelType>[] => {
  if (!supportedChannelTypes || supportedChannelTypes.length === 0) {
    return channelTypeOptions;
  }
  return channelTypeOptions.filter((option) =>
    supportedChannelTypes.includes(option.value)
  );
};

/**
 * Determines whether a notification channel should be shown in the
 * listing when `aclpAlerting.notificationChannelTypes` is set.
 * Channel types that are not selectable (e.g. slack, pagerduty) are
 * always shown.
 */
export const shouldShowNotificationChannel = (
  channelType: ChannelType,
  supportedChannelTypes?: ChannelType[]
): boolean => {
  if (!supportedChannelTypes || supportedChannelTypes.length === 0) {
    return true;
  }

  const selectableValues = channelTypeOptions.map((option) => option.value);
  if (!selectableValues.includes(channelType)) {
    return true;
  }

  return supportedChannelTypes.includes(channelType);
};
