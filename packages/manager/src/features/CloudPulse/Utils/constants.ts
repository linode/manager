import { DateTimeRangePicker } from '@linode/ui';

import type { AssociatedEntityType } from '../shared/types';
import type { Filter } from '@linode/api-v4';
import type { DurationLike } from 'luxon';

export const DASHBOARD_ID = 'dashboardId';

export const ALL_MODELS_OPTION = {
  id: 'all_models',
  label: 'All Models',
};

export const ALL_API_KEYS_OPTION = {
  id: 'all_api_keys',
  label: 'All API Keys',
};

export const MODEL_ID = 'model_id';

export const PRIMARY_NODE = 'primary';

export const SECONDARY_NODE = 'secondary';

export const REGION = 'region';

export const ENTITY_REGION = 'entity_region';

export const ENDPOINT = 'endpoint';

export const PARENT_ENTITY_REGION = 'associated_entity_region';

export const RESOURCES = 'resources';

export const NODEBALANCER_ID = 'nodebalancer_id';

export const INTERVAL = 'interval';

export const TIME_DURATION = 'dateTimeDuration';

export const AGGREGATE_FUNCTION = 'aggregateFunction';

export const GROUP_BY = 'groupBy';

export const SIZE = 'size';

export const LABEL = 'label';

export const NODE_TYPE = 'node_type';

export const REFRESH = 'refresh';

export const TIME_GRANULARITY = 'timeGranularity';

export const TAGS = 'tags';

export const RELATIVE_TIME_DURATION = 'relative_time_duration';

export const RESOURCE_ID = 'resource_id';

export const WIDGETS = 'widgets';

export const PORT = 'port';

export const INTERFACE_ID = 'interface_id';

export const FIREWALL = 'Firewall';

export const STATUS_CODE = 'status_code';

export const PORTS_HELPER_TEXT =
  'Enter one or more port numbers (1-65535) separated by commas.';

export const PORTS_ERROR_MESSAGE =
  'Enter valid port numbers as integers separated by commas without spaces.';

export const PORTS_RANGE_ERROR_MESSAGE =
  'Port numbers must be between 1 and 65535.';

export const PORTS_LEADING_ZERO_ERROR_MESSAGE =
  'Leading zeros are not allowed.';

export const PORTS_CONSECUTIVE_COMMAS_ERROR_MESSAGE =
  'Use a single comma to separate port numbers.';

export const PORTS_LEADING_COMMA_ERROR_MESSAGE =
  'First character must be an integer.';

export const PORTS_LIMIT_ERROR_MESSAGE =
  'Port list must be 100 characters or less.';

export const STATUS_CODE_HELPER_TEXT =
  'Enter one or more Status Codes separated by commas.';

export const STATUS_CODE_ERROR_MESSAGE =
  'Enter valid status codes as integers separated by commas without spaces.';

export const STATUS_CODE_CONSECUTIVE_COMMAS_ERROR_MESSAGE =
  'Use a single comma to separate status codes.';
export const STATUS_CODE_LEADING_COMMA_ERROR_MESSAGE =
  'First character must be an integer.';

export const STATUS_CODE_LIMIT_ERROR_MESSAGE =
  'Status code list must be 100 characters or less.';

export const PORTS_PLACEHOLDER_TEXT = 'e.g., 80,443,3000';

export const INTERFACE_IDS_HELPER_TEXT =
  'Enter one or more interface ID numbers separated by commas.';

export const INTERFACE_IDS_ERROR_MESSAGE =
  'Enter valid interface ID numbers as integers separated by commas without spaces.';

export const INTERFACE_IDS_CONSECUTIVE_COMMAS_ERROR_MESSAGE =
  'Use a single comma to separate interface ID numbers.';

export const INTERFACE_IDS_LEADING_COMMA_ERROR_MESSAGE =
  'First character must be an integer.';

export const INTERFACE_IDS_LIMIT_ERROR_MESSAGE =
  'Interface IDs list must be 100 characters or less.';

export const INTERFACE_IDS_PLACEHOLDER_TEXT = 'e.g., 1234,5678';

export const CLUSTERS_TOOLTIP_TEXT =
  'This list includes only LKE Enterprise clusters.';

export const NO_REGION_MESSAGE: Record<number, string> = {
  1: 'No database clusters configured in any regions.',
  2: 'No Linodes configured in any regions.',
  3: 'No NodeBalancers configured in any regions.',
  4: 'No firewalls configured in any Linode regions.',
  6: 'No Object Storage buckets configured in any region.',
  7: 'No volumes configured in any regions.',
  8: 'No firewalls configured in any Nodebalancer regions.',
  9: 'No LKE clusters configured in any regions.',
  5: 'No Network Load Balancers configured in any regions.',
};

export const HELPER_TEXT: Record<string, string> = {
  [PORT]: PORTS_HELPER_TEXT,
  [INTERFACE_ID]: INTERFACE_IDS_HELPER_TEXT,
};

export const PLACEHOLDER_TEXT: Record<string, string> = {
  [PORT]: PORTS_PLACEHOLDER_TEXT,
  [INTERFACE_ID]: INTERFACE_IDS_PLACEHOLDER_TEXT,
};

export const ORDER_BY_LABLE_ASC = {
  '+order': 'asc',
  '+order_by': 'label',
};

export const RESOURCE_FILTER_MAP: Record<string, Filter> = {
  dbaas: {
    platform: 'rdbms-default',
    ...ORDER_BY_LABLE_ASC,
  },
  linode: {
    ...ORDER_BY_LABLE_ASC,
  },
  nodebalancer: {
    ...ORDER_BY_LABLE_ASC,
  },
  firewall: {
    ...ORDER_BY_LABLE_ASC,
  },
  netloadbalancer: {
    ...ORDER_BY_LABLE_ASC,
  },
  blockstorage: {
    ...ORDER_BY_LABLE_ASC,
  },
};

export const ASSOCIATED_ENTITY_METRIC_MAP: Record<
  AssociatedEntityType,
  string
> = {
  linode: 'Linode',
  nodebalancer: 'Node Balancer',
};

/**
 * Configuration constants for virtualized list rendering
 */
export const VIRTUALIZATION_CONFIG = {
  /** Height of each item in the virtualized list (px) */
  ITEM_HEIGHT: 36,
  /** Maximum visible height of the virtualized list (px) - shows ~8 items */
  MAX_VISIBLE_HEIGHT: 389,
  /** Minimum number of items before virtualization is enabled */
  THRESHOLD: 100,
};

/**
 * Delay times for loading indicators (milliseconds)
 */
export const LOADING_DELAYS = {
  /** Default delay before showing loading indicator */
  DEFAULT: 5000,
  /** Extended delay for large dataset operations */
  LARGE_DATASET: 10000,
};

export const PRESET_TO_DURATION_MAP: Record<string, DurationLike> = {
  [DateTimeRangePicker.PRESET_LABELS.LAST_30_MINUTES]: {
    minutes: 30,
  },
  [DateTimeRangePicker.PRESET_LABELS.LAST_HOUR]: {
    hours: 1,
  },
  [DateTimeRangePicker.PRESET_LABELS.LAST_12_HOURS]: {
    hours: 12,
  },
  [DateTimeRangePicker.PRESET_LABELS.LAST_DAY]: {
    days: 1,
  },
  [DateTimeRangePicker.PRESET_LABELS.LAST_7_DAYS]: {
    days: 7,
  },
  [DateTimeRangePicker.PRESET_LABELS.LAST_30_DAYS]: {
    days: 30,
  },
};

export const INFERENCE_UNITS_BANNER_TEXT =
  'IUs = tokens × model rate (¢ per 1M tokens) ÷ 1,000,000';

export const INFERENCE_UNITS_BANNER_LEARN_MORE_TEXT = 'Learn More';

export const INFERENCE_UNITS_BANNER_LEARN_MORE_URL =
  'https://techdocs.akamai.com/cloud-computing/docs/akamai-cloud-pulse';
