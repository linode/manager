import type { FieldPath } from 'react-hook-form';

import type { CreateAlertDefinitionForm } from './CreateAlert/types';
import type {
  AlertDefinitionScope,
  AlertSeverityType,
  AlertStatusType,
  ChannelType,
  DimensionFilterOperatorType,
  MetricAggregationType,
  MetricOperatorType,
} from '@linode/api-v4';
import type { Status } from 'src/components/StatusIcon/StatusIcon';

export interface Item<L extends string, T> {
  label: L;
  value: T;
}
export const alertSeverityOptions: Item<string, AlertSeverityType>[] = [
  { label: 'Info', value: 3 },
  { label: 'Low', value: 2 },
  { label: 'Medium', value: 1 },
  { label: 'Severe', value: 0 },
];

export const engineTypeOptions: Item<string, string>[] = [
  {
    label: 'MySQL',
    value: 'mysql',
  },
  {
    label: 'PostgreSQL',
    value: 'postgresql',
  },
  {
    label: 'Valkey',
    value: 'valkey',
  },
];

export const metricOperatorOptions: Item<string, MetricOperatorType>[] = [
  {
    label: '>',
    value: 'gt',
  },
  {
    label: '<',
    value: 'lt',
  },
  {
    label: '>=',
    value: 'gte',
  },
  {
    label: '<=',
    value: 'lte',
  },
  {
    label: '=',
    value: 'eq',
  },
];

export const metricAggregationOptions: Item<string, MetricAggregationType>[] = [
  {
    label: 'Avg',
    value: 'avg',
  },
  {
    label: 'Min',
    value: 'min',
  },
  {
    label: 'Max',
    value: 'max',
  },
  {
    label: 'Count',
    value: 'count',
  },
  {
    label: 'Sum',
    value: 'sum',
  },
];

export const dimensionOperatorOptions: Item<
  string,
  DimensionFilterOperatorType
>[] = [
  {
    label: 'Equal',
    value: 'eq',
  },
  {
    label: 'Not Equal',
    value: 'neq',
  },
  {
    label: 'Starts with',
    value: 'startswith',
  },
  {
    label: 'Ends with',
    value: 'endswith',
  },
  {
    label: 'In',
    value: 'in',
  },
];

export const textFieldOperators = ['endswith', 'startswith'];

export const entityGroupingOptions: Item<string, AlertDefinitionScope>[] = [
  { label: 'Account', value: 'account' },
  { label: 'Region', value: 'region' },
  { label: 'Entity', value: 'entity' },
];

export const entityGroupMap: Record<AlertDefinitionScope, string> = {
  account: 'Account',
  region: 'Region',
  entity: 'Entity',
};

/**
 * The group-by dimension value representing the alert entity. The backend always
 * expects this value from the UI, regardless of how the entity is labeled above it.
 */
export const ENTITY_DIMENSION = 'entity_id';

export interface EntityGroupByConfig {
  /**
   * Metric-definition dimension labels that alias the entity (e.g. `api_key_id` for
   * inference) and must be excluded from the group-by options.
   */
  excludedDimensions?: string[];
  /**
   * Display label shown for the entity dimension in group-by.
   * Defaults to 'Entity' when not provided.
   */
  label?: string;
  /** Whether the entity dimension can be removed from group-by. Defaults to false. */
  removable?: boolean;
}

/**
 * Service-type-specific configuration for the entity group-by dimension.
 * Only services that deviate from the default (label 'Entity', not removable,
 * no aliased dimensions) need an entry here.
 */
export const entityGroupByConfigByServiceType: Record<
  string,
  EntityGroupByConfig
> = {
  inference: {
    label: 'API Key',
    removable: true,
    excludedDimensions: ['api_key_id'],
  },
  objectstorage: {
    removable: true,
  },
};

export const severityMap: Record<AlertSeverityType, string> = {
  0: 'Severe',
  1: 'Medium',
  2: 'Low',
  3: 'Info',
};

export const alertStatusToIconStatusMap: Record<AlertStatusType, Status> = {
  disabled: 'inactive',
  enabled: 'active',
  failed: 'error',
  provisioning: 'other',
  disabling: 'other',
  enabling: 'other',
};

export const channelTypeOptions: Item<string, ChannelType>[] = [
  {
    label: 'Email',
    value: 'email',
  },
  {
    label: 'Webhook',
    value: 'webhook',
  },
];

export const channelTypeMap: Record<ChannelType, string> = {
  email: 'Email',
  pagerduty: 'PagerDuty',
  slack: 'Slack',
  webhook: 'Webhook',
};

export const metricOperatorTypeMap: Record<MetricOperatorType, string> = {
  eq: '=',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
};
export const aggregationTypeMap: Record<MetricAggregationType, string> = {
  avg: 'Avg',
  count: 'Count',
  max: 'Max',
  min: 'Min',
  sum: 'Sum',
};
export const dimensionOperatorTypeMap: Record<
  DimensionFilterOperatorType,
  string
> = {
  endswith: 'ends with',
  eq: 'equal',
  neq: 'not equal',
  startswith: 'starts with',
  in: 'in',
};

export const alertStatuses: Record<AlertStatusType, string> = {
  disabled: 'Disabled',
  enabled: 'Enabled',
  failed: 'Failed',
  disabling: 'Disabling',
  enabling: 'Enabling',
  provisioning: 'Provisioning',
};

export const alertStatusOptions: Item<string, AlertStatusType>[] =
  Object.entries(alertStatuses).map(([key, label]) => ({
    label,
    value: key as AlertStatusType,
  }));

export const engineTypeMap: Record<string, string> = {
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  valkey: 'Valkey',
};

export const CREATE_ALERT_ERROR_FIELD_MAP: Record<
  string,
  FieldPath<CreateAlertDefinitionForm>
> = {
  channel_ids: 'channel_ids',
  entity_ids: 'entity_ids',
  rule_criteria: 'rule_criteria.rules',
};

export const MULTILINE_ERROR_SEPARATOR = '|';
export const SINGLELINE_ERROR_SEPARATOR = '\t';

export const CREATE_ALERT_SUCCESS_MESSAGE =
  'Alert created. It may take up to 5 minutes for your alert to be enabled.';

export const UPDATE_ALERT_SUCCESS_MESSAGE =
  'Alert updated. It may take up to 5 minutes for changes to be applied.';

export const DISABLE_ALERT_SUCCESS_MESSAGE =
  'Alert disabled. It may take up to 5 minutes for your changes to take effect.';

export const ENABLE_ALERT_SUCCESS_MESSAGE =
  'Alert enabled. It may take up to 5 minutes for your changes to take effect.';

export const DISABLE_ALERT_FAILED_MESSAGE = 'Failed to disable an Alert.';

export const ENABLE_ALERT_FAILED_MESSAGE = 'Failed to enable an Alert.';

export const ACCOUNT_GROUP_INFO_MESSAGE =
  'This alert applies to all entities associated with your account, and will be applied to any new entities that are added. The alert is triggered per entity rather than being based on the aggregated data for all entities.';

export const REGION_GROUP_INFO_MESSAGE =
  'This alert applies to all entities associated with selected regions, and will be applied to any new entities that are added. The alert is triggered per entity rather than being based on the aggregated data for all entities.';

export const ALERT_SCOPE_TOOLTIP_TEXT =
  'The set of entities to which the alert applies: account-wide, specific regions, or individual entities.';

export const ALERT_SCOPE_TOOLTIP_CONTEXTUAL =
  'Indicates whether the alert applies to all entities in the account, entities in specific regions, or just this entity.';

export type AlertFormMode = 'create' | 'edit' | 'view';

export type SelectDeselectAll = 'Deselect All' | 'Select All';

export const DELETE_ALERT_SUCCESS_MESSAGE = 'Alert successfully deleted.';

export const PORTS_TRAILING_COMMA_ERROR_MESSAGE =
  'Trailing comma is not allowed.';

export const PORT_HELPER_TEXT = 'Enter a port number (1-65535).';

export const PORTS_PLACEHOLDER_TEXT = 'e.g., 80,443,3000';

export const PORT_PLACEHOLDER_TEXT = 'e.g., 80';

export const VIP_PLACEHOLDER_TEXT = 'Enter VIP address';
export const NODE_ID_PLACEHOLDER_TEXT = 'Enter Node ID';
export const NODE_ID_HELPER_TEXT =
  'Enter one or more Node IDs separated by commas.';
export const VIP_HELPER_TEXT =
  'Enter one or more VIP addresses separated by commas.';

export const CONFIGS_HELPER_TEXT =
  'Enter one or more configuration IDs separated by commas.';

export const CONFIGS_ERROR_MESSAGE =
  'Enter valid configuration ID numbers as integers separated by commas without spaces.';

export const CONFIG_ERROR_MESSAGE = 'Enter a valid configuration ID number.';
export const CONFIG_HELPER_TEXT = 'Enter a configuration ID number.';
export const CONFIG_IDS_CONSECUTIVE_COMMAS_ERROR_MESSAGE =
  'Use a single comma to separate configuration IDs.';

export const CONFIG_IDS_LEADING_COMMA_ERROR_MESSAGE =
  'First character must be an integer.';
export const CONFIG_ID_PLACEHOLDER_TEXT = 'e.g., 12345';
export const CONFIGS_ID_PLACEHOLDER_TEXT = 'e.g., 1234,5678';

export const INTERFACE_ID_ERROR_MESSAGE = 'Enter a valid interface ID number.';
export const INTERFACE_ID_HELPER_TEXT = 'Enter an interface ID number.';

export const STATUS_CODE_PLACEHOLDER_TEXT = 'e.g., 200';
export const STATUS_CODES_PLACEHOLDER_TEXT = 'e.g., 200,403,500';

export const STATUS_CODE_HELPER_TEXT = 'Enter a status code number.';
export const STATUS_CODES_HELPER_TEXT =
  'Enter one or more status codes separated by commas.';

export const STATUS_CODE_ERROR_MESSAGE = 'Enter a valid status code number.';
export const STATUS_CODES_ERROR_MESSAGE =
  'Enter valid status codes as integers separated by commas.';

export const entityLabelMap = {
  linode: 'Linode',
  nodebalancer: 'Node Balancer',
};

export const entityTypeTooltipText =
  'Select a firewall entity type to filter the list in the Entities section. The metrics and dimensions in the Criteria section will update automatically based on your selection.';

export const CREATE_CHANNEL_SUCCESS_MESSAGE =
  'Notification channel created successfully. You can now use it to deliver alert notifications.';

export const CREATE_CHANNEL_FAILED_MESSAGE =
  'Failed to create the notification channel. Verify the configuration details and try again.';

export const UPDATE_CHANNEL_SUCCESS_MESSAGE =
  'Notification channel updated successfully. All changes have been saved.';

export const UPDATE_CHANNEL_FAILED_MESSAGE =
  'Failed to update the notification channel. Verify the details and try again.';

export const DELETE_CHANNEL_TOOLTIP_TEXT =
  'This channel is linked to active alerts. Please reassign or remove those alerts before deleting this channel.';

export const DELETE_CHANNEL_SUCCESS_MESSAGE =
  'Notification channel deleted successfully.';

export const DELETE_CHANNEL_FAILED_MESSAGE =
  'Failed to delete the notification channel. Ensure it is not in use and try again.';

export const CLONE_ALERT_NAME_SUFFIX = '_Clone 1';

export const CLONE_ALERT_SUCCESS_MESSAGE =
  'Alert definition was successfully cloned.';

export const NETWORK_QUOTA_USAGE_METRIC = 'vm_network_transfer_usage_pct';

export const NETWORK_QUOTA_USAGE_BANNER_TEXT =
  "Evaluation Period doesn't apply to Network Quota Usage, which instead uses fixed system calculation intervals. These settings still apply to any other metrics included in this alert.";
