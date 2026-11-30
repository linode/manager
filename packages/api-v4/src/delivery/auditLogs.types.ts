import type {
  auditLogEqualityOperators,
  auditLogFilterFields,
  auditLogFilterOperators,
  auditLogListOperators,
  auditLogRangeOperators,
  auditLogRelativeTimeUnits,
  auditLogResourceFilterFields,
  auditLogSortOrders,
  auditLogStringFilterFields,
} from '@linode/validation';

export const auditLogEventType = {
  Config: 'com.akamai.audit.config',
  Login: 'com.akamai.audit.login',
} as const;

export type AuditLogEventType =
  (typeof auditLogEventType)[keyof typeof auditLogEventType];

export interface AuditLogEvent {
  actor_email: string;
  actor_source_ip: string;
  actor_user_agent: string;
  actor_username: string;
  event_payload: string; // JSON-encoded string of the raw event
  id: string;
  is_success: boolean;
  source: string;
  time: string;
  type: AuditLogEventType;
}

export type AuditLogQueryLinkRel =
  | 'first'
  | 'last'
  | 'next'
  | 'previous'
  | 'self';

export interface AuditLogQueryLink {
  allow: string[];
  href: string;
  rel: AuditLogQueryLinkRel;
}

export interface AuditLogQueryMetadata {
  eviction_time: string;
  links: AuditLogQueryLink[];
  page: number;
  request_time: string;
  rows: number;
  time_range: {
    end: string;
    start: string;
  };
  total_pages: number;
  total_rows: number;
}

export interface AuditLogQuery {
  data: AuditLogEvent[];
  metadata: AuditLogQueryMetadata;
}

export type AuditLogQuerySortOrder = (typeof auditLogSortOrders)[number];

export type AuditLogFilterOperator = (typeof auditLogFilterOperators)[number];

type AuditLogListOperator = (typeof auditLogListOperators)[number];
type AuditLogEqualityOperator = (typeof auditLogEqualityOperators)[number];
type AuditLogRangeOperator = (typeof auditLogRangeOperators)[number];

export type AuditLogStringFilterField =
  (typeof auditLogStringFilterFields)[number];

export type AuditLogResourceFilterField =
  (typeof auditLogResourceFilterFields)[number];

export type AuditLogFilterField = (typeof auditLogFilterFields)[number];

export interface AuditLogStringFilter {
  field: AuditLogStringFilterField;
  operator: Exclude<AuditLogFilterOperator, AuditLogRangeOperator>;
  value: string | string[];
}

export interface AuditLogResponseCodeFilter {
  field: 'response_code';
  operator:
    | AuditLogEqualityOperator
    | AuditLogListOperator
    | AuditLogRangeOperator;
  value: number | number[];
}

export interface AuditLogIsSuccessFilter {
  field: 'is_success';
  operator: AuditLogEqualityOperator;
  value: boolean;
}

// resource_id requires a resource_type filter
export interface AuditLogResourceFilter {
  field: AuditLogResourceFilterField;
  operator: AuditLogEqualityOperator | AuditLogListOperator;
  value: string | string[];
}

export type AuditLogFilter =
  | AuditLogIsSuccessFilter
  | AuditLogResourceFilter
  | AuditLogResponseCodeFilter
  | AuditLogStringFilter;

export type AuditLogRelativeTimeUnit =
  (typeof auditLogRelativeTimeUnits)[number];

export interface AuditLogRelativeTimeDuration {
  unit: AuditLogRelativeTimeUnit;
  value: number; // integer >= 1
}

export interface AuditLogAbsoluteTimeDuration {
  end: string;
  start: string;
}

interface AuditLogQueryPayloadBase {
  filters?: AuditLogFilter[];
  is_async?: boolean;
  sort_order?: AuditLogQuerySortOrder;
}

// Exactly one of relative_time_duration / absolute_time_duration is allowed
export type AuditLogQueryPayload = AuditLogQueryPayloadBase &
  (
    | {
        absolute_time_duration: AuditLogAbsoluteTimeDuration;
        relative_time_duration?: never;
      }
    | {
        absolute_time_duration?: never;
        relative_time_duration: AuditLogRelativeTimeDuration;
      }
  );
