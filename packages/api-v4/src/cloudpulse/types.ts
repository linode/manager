import type { AccountCapability } from 'src/account';

export type AlertSeverityType = 0 | 1 | 2 | 3;
export type MetricAggregationType = 'avg' | 'count' | 'max' | 'min' | 'sum';
export type MetricOperatorType = 'eq' | 'gt' | 'gte' | 'lt' | 'lte';
export type CloudPulseServiceType =
  | 'ai'
  | 'blockstorage'
  | 'dbaas'
  | 'firewall'
  | 'inference'
  | 'linode'
  | 'lke'
  | 'logs'
  | 'netloadbalancer'
  | 'nodebalancer'
  | 'objectstorage';
export type AlertClass = 'dedicated' | 'shared';
export type DimensionFilterOperatorType =
  | 'endswith'
  | 'eq'
  | 'in'
  | 'neq'
  | 'startswith';
export type AlertDefinitionType = 'system' | 'user';
export type AlertDefinitionScope = 'account' | 'entity' | 'region';
export type AlertStatusType =
  | 'disabled'
  | 'disabling'
  | 'enabled'
  | 'enabling'
  | 'failed'
  | 'provisioning';
export type CriteriaConditionType = 'ALL';
export type MetricUnitType =
  | 'bit_per_second'
  | 'byte'
  | 'GB'
  | 'KB'
  | 'MB'
  | 'millisecond'
  | 'number'
  | 'percent'
  | 'second';
export type NotificationStatus = 'Disabled' | 'Enabled';
export type ChannelType = 'email' | 'pagerduty' | 'slack' | 'webhook';
export type AlertNotificationType = 'system' | 'user';
type AlertNotificationEmail = 'email';
type AlertNotificationSlack = 'slack';
type AlertNotificationPagerDuty = 'pagerduty';
type AlertNotificationWebHook = 'webhook';
export type WidgetGroupByType = 'default' | 'toggles';
export type EmailRecipientType =
  | 'admin_users'
  | 'read_users'
  | 'read_write_users'
  | 'user';
export interface Dashboard {
  created: string;
  group_by?: string[];
  id: number;
  label: string;
  service_type: CloudPulseServiceType;
  time_duration: TimeDuration;
  updated: string;
  widget_groups?: WidgetGroup[];
  widgets: Widgets[];
}

export interface WidgetGroup {
  group_by_type: WidgetGroupByType;
  name: string;
  options?: {
    toggles: WidgetGroupOptions[];
  };
}

export interface WidgetGroupOptions {
  dimension: string;
  is_checked: boolean;
  name: string;
}

export interface TimeGranularity {
  label?: string;
  unit: string;
  value: number;
}

export interface TimeDuration {
  unit: string;
  value: number;
}

export interface DateTimeWithPreset {
  end: string;
  preset?: string;
  start: string;
  timeZone?: string;
}

export interface WidgetGroupPreference {
  name: string;
  toggle?: string;
}

export interface Widgets {
  aggregate_function: string;
  chart_type: 'area' | 'bar' | 'donut' | 'kpi' | 'line' | 'pie' | 'stacked-bar';
  color: string;
  description: string;
  entity_ids: string[];
  filters: Filters[];
  group_by?: string[];
  include_others?: boolean;
  label: string;
  legacy_legend?: boolean;
  metric: string;
  namespace_id: number;
  region_id: number;
  service_type: CloudPulseServiceType;
  serviceType: CloudPulseServiceType;
  size: number;
  summary_level_aggregate_function?: Exclude<MetricAggregationType, 'count'>;
  time_duration: TimeDuration;
  time_granularity: TimeGranularity;
  topN?: number;
  unit: string;
  widget_grouping?: string;
  widget_order: number;
  y_label: string;
}

export interface Filters {
  dimension_label: string;
  operator: DimensionFilterOperatorType;
  value: string;
}

export type FilterValue =
  | DateTimeWithPreset
  | number
  | number[]
  | string
  | string[]
  | undefined
  | WidgetFilterValue
  | WidgetGroupPreference;

type WidgetFilterValue = { [key: string]: AclpWidget };

export interface AclpConfig {
  [key: string]: FilterValue;
  widgetGroup?: WidgetGroupPreference;
  widgets?: WidgetFilterValue;
}

export interface AclpWidget {
  aggregateFunction: string;
  filters: Filters[];
  groupBy?: string[];
  label: string;
  size: number;
  timeGranularity: TimeGranularity;
}

export interface MetricDefinition {
  available_aggregate_functions: string[];
  dimensions: Dimension[];
  is_alertable: boolean;
  label: string;
  metric: string;
  metric_type: string;
  scrape_interval: string;
  unit: string;
}

export interface Dimension {
  dimension_label: string;
  label: string;
  values: string[];
}

export interface JWETokenPayLoad {
  entity_ids?: number[];
}

export interface JWEToken {
  token: string;
}

export interface Metric {
  aggregate_function: string;
  name: string;
}

export interface CloudPulseMetricsRequest {
  absolute_time_duration: DateTimeWithPreset | undefined;
  associated_entity_region?: string;
  entity_ids: number[] | string[] | undefined;
  entity_region?: string;
  filters?: Filters[];
  group_by?: string[];
  include_aggregations?: boolean;
  include_others?: boolean;
  metrics: Metric[];
  relative_time_duration: TimeDuration | undefined;
  time_granularity: TimeGranularity | undefined;
  topN?: number;
}

export interface CloudPulseMetricsResponse {
  data: CloudPulseMetricsResponseData;
  isPartial: boolean;
  stats: {
    series_fetched: number;
  };
  status: string;
}

export interface CloudPulseMetricsResponseAggregations {
  metric: string;
  stats: {
    avg: number;
    last: number;
    max: number;
    min: number;
    sum: number;
  };
}

export interface CloudPulseMetricsResponseData {
  aggregations?: CloudPulseMetricsResponseAggregations[];
  result: CloudPulseMetricsList[];
  result_type: string;
}

export interface CloudPulseMetricsList {
  metric: { [resourceName: string]: string };
  values: [number, null | string][];
}

export interface ServiceAlert {
  evaluation_period_seconds: number[];
  polling_interval_seconds: number[];
  scope: AlertDefinitionScope[];
}

export interface Service {
  alert: ServiceAlert;
  label: string;
  regions: string;
  service_type: CloudPulseServiceType;
}

export interface ServiceTypesList {
  data: Service[];
}

export interface CreateAlertDefinitionPayload {
  channel_ids: number[];
  description?: string;
  entity_ids?: string[];
  group_by?: string[];
  label: string;
  regions?: string[];
  rule_criteria: {
    rules: MetricCriteria[];
  };
  severity: AlertSeverityType;
  tags?: string[];
  trigger_conditions: TriggerCondition;
}

export interface MetricCriteria {
  aggregate_function: MetricAggregationType;
  dimension_filters?: DimensionFilter[];
  metric: string;
  operator: MetricOperatorType;
  threshold: number;
}

export interface AlertDefinitionMetricCriteria
  extends Omit<MetricCriteria, 'dimension_filters'> {
  dimension_filters?: AlertDefinitionDimensionFilter[];
  label: string;
  unit: string;
}
export interface DimensionFilter {
  dimension_label: string;
  operator: DimensionFilterOperatorType;
  value: string;
}

export interface AlertDefinitionDimensionFilter extends DimensionFilter {
  label: string;
}
export interface TriggerCondition {
  criteria_condition: CriteriaConditionType;
  evaluation_period_seconds: number;
  polling_interval_seconds: number;
  trigger_occurrences: number;
}
export interface Alert {
  alert_channels: {
    id: number;
    label: string;
    type: 'alert-channel';
    url: string;
  }[];
  class?: AlertClass;
  created: string;
  created_by: string;
  description: string;
  entities: {
    count: number;
    has_more_resources: boolean;
    url: string;
  };
  group_by: string[];
  id: number;
  label: string;
  regions?: string[];
  rule_criteria: {
    rules: AlertDefinitionMetricCriteria[];
  };
  scope: AlertDefinitionScope;
  service_type: CloudPulseServiceType;
  severity: AlertSeverityType;
  status: AlertStatusType;
  tags: string[];
  trigger_conditions: TriggerCondition;
  type: AlertDefinitionType;
  updated: string;
  updated_by: string;
}

interface NotificationChannelAlertInfo {
  alert_count: number;
  type: 'alerts-definitions';
  url: string;
}
interface NotificationChannelBase {
  alerts: NotificationChannelAlertInfo;
  channel_type: ChannelType;
  created: string;
  created_by: string;
  id: number;
  label: string;
  status: NotificationStatus;
  type: AlertNotificationType;
  updated: string;
  updated_by: string;
}

interface NotificationChannelEmail extends NotificationChannelBase {
  channel_type: AlertNotificationEmail;
  details: {
    email: {
      recipient_type: EmailRecipientType;
      usernames: string[];
    };
  };
}

interface NotificationChannelSlack extends NotificationChannelBase {
  channel_type: AlertNotificationSlack;
  details: {
    slack: {
      slack_channel: string;
      slack_webhook_url: string;
    };
  };
}

interface NotificationChannelPagerDuty extends NotificationChannelBase {
  channel_type: AlertNotificationPagerDuty;
  details: {
    pagerduty: {
      attributes: string[];
      description: string;
      service_api_key: string;
    };
  };
}
export type WebhookAuthenticationType = 'basic' | 'none';
export type WebhookDataCompressionType = 'gzip' | 'none';

export interface WebhookCustomHeader {
  name: string;
  value: string;
}

/**
 * Client certificate details as returned by the API. The `client_private_key`
 * is write-only and is never included in the response.
 */
export interface WebhookClientCertificateDetailsResponse {
  client_ca_certificate: string;
  client_certificate: string;
  tls_hostname?: string;
}

interface NotificationChannelWebHook extends NotificationChannelBase {
  channel_type: AlertNotificationWebHook;
  details: {
    webhook: {
      authentication: {
        type: WebhookAuthenticationType;
      };
      client_certificate_details?: WebhookClientCertificateDetailsResponse;
      custom_headers: WebhookCustomHeader[];
      data_compression: WebhookDataCompressionType;
      endpoint_url: string;
    };
  };
}
export type NotificationChannel =
  | NotificationChannelEmail
  | NotificationChannelPagerDuty
  | NotificationChannelSlack
  | NotificationChannelWebHook;

export interface EditAlertDefinitionPayload {
  channel_ids?: number[];
  description?: string;
  entity_ids?: string[];
  group_by?: string[];
  label?: string;
  regions?: string[];
  rule_criteria?: {
    rules: MetricCriteria[];
  };
  severity?: AlertSeverityType;
  status?: AlertStatusType;
  tags?: string[];
  trigger_conditions?: TriggerCondition;
}

export interface EditAlertPayloadWithService
  extends EditAlertDefinitionPayload {
  alertId: number;
  serviceType: CloudPulseServiceType;
}

export type AlertStatusUpdateType = 'Disable' | 'Enable';

export interface EntityAlertUpdatePayload {
  alert: Alert;
  entityId: string;
}

export interface DeleteAlertPayload {
  alertId: number;
  serviceType: CloudPulseServiceType;
}

export const capabilityServiceTypeMapping: Record<
  CloudPulseServiceType,
  AccountCapability
> = {
  linode: 'Linodes',
  dbaas: 'Managed Databases',
  nodebalancer: 'NodeBalancers',
  firewall: 'Cloud Firewall',
  objectstorage: 'Object Storage',
  blockstorage: 'Block Storage',
  lke: 'Kubernetes',
  netloadbalancer: 'Network LoadBalancer',
  logs: 'Akamai Cloud Pulse Logs',
  ai: 'AI Inference',
  inference: 'AI Inference',
};

/**
 * Represents the payload for CloudPulse alerts, included only when the ACLP beta mode is enabled.
 *
 * In Beta mode, the `alerts` object contains enabled system and user alert IDs.
 * - Legacy mode: `alerts` is not included (read-only mode).
 * - Beta mode: `alerts` is passed and editable.
 */
export interface CloudPulseAlertsPayload {
  /**
   * Array of enabled system alert IDs in ACLP (Beta) mode.
   * Only included in Beta mode.
   */
  system_alerts?: number[];
  /**
   * Array of enabled user alert IDs in ACLP (Beta) mode.
   * Only included in Beta mode.
   */
  user_alerts?: number[];
}

interface EmailDetail {
  email: {
    usernames: string[];
  };
}

/**
 * The webhook `authentication`/`client_certificate_details` shapes used when
 * writing (create/edit/verify) a webhook channel. These include write-only
 * secrets (password, private key) that are never returned by the API.
 */
export interface WebhookAuthenticationPayload {
  details?: null | Partial<{
    basic_authentication_password: string;
    basic_authentication_user: string;
  }>;
  type?: WebhookAuthenticationType;
}

export interface WebhookClientCertificateDetailsPayload {
  client_ca_certificate: string;
  client_certificate: string;
  client_private_key: string;
  tls_hostname?: string;
}

export interface WebhookDetailPayload {
  authentication?: WebhookAuthenticationPayload;
  client_certificate_details?: null | Partial<WebhookClientCertificateDetailsPayload>;
  custom_headers?: WebhookCustomHeader[];
  data_compression?: WebhookDataCompressionType;
  endpoint_url: string;
}

interface WebhookDetail {
  webhook: WebhookDetailPayload;
}

export type CreateNotificationChannelPayload =
  | {
      /**
       * The type of channel to create.
       */
      channel_type: AlertNotificationEmail;
      /**
       * The details of the channel to create.
       */
      details: EmailDetail;
      /**
       * The label of the channel to create.
       */
      label: string;
    }
  | {
      /**
       * The type of channel to create.
       */
      channel_type: AlertNotificationWebHook;
      /**
       * The details of the channel to create.
       */
      details: WebhookDetail;
      /**
       * The label of the channel to create.
       */
      label: string;
    };

export type EditNotificationChannelPayload =
  | {
      /**
       * The details of the channel to edit.
       */
      details: EmailDetail;
      /**
       * The label of the channel to edit.
       */
      label: string;
    }
  | {
      /**
       * The details of the channel to edit.
       */
      details: WebhookDetail;
      /**
       * The label of the channel to edit.
       */
      label: string;
    };

/**
 * Payload/response for the `/monitor/alert-channels/verify` endpoint, used to
 * test a channel's connection details before creating/saving it. Only
 * `webhook` is supported today; other channel types can be added here later.
 */
export interface VerifyNotificationChannelPayload {
  webhook: WebhookDetailPayload;
}

export interface VerifyNotificationChannelResponse {
  webhook: {
    http_status: number;
    response: string;
  };
}

export type EditNotificationChannelPayloadWithId =
  EditNotificationChannelPayload & {
    /**
     * The ID of the channel to edit.
     */
    channelId: number;
  };

export interface DeleteChannelPayload {
  /**
   * The ID of the channel to delete.
   */
  channelId: number;
}

export interface NotificationChannelAlerts {
  id: number;
  label: string;
  service_type: CloudPulseServiceType;
  type: 'alerts-definitions';
  url: string;
}

export interface Entities {
  id: string;
  label: string;
  type: string;
  url: string;
}

export interface CloneAlertPayloadWithService
  extends CreateAlertDefinitionPayload {
  originalAlertId: number;
  serviceType: CloudPulseServiceType;
}
