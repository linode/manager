import { array, boolean, mixed, number, object, string } from 'yup';

import type { Schema } from 'yup';

// Audit Logs Query
export const auditLogEqualityOperators = ['EQUAL', 'NOT_EQUAL'] as const;
export const auditLogListOperators = ['IN_LIST', 'NOT_IN_LIST'] as const;
export const auditLogRangeOperators = ['LESS_THAN', 'GREATER_THAN'] as const;
export const auditLogTextOperators = [
  'BEGINS_WITH',
  'NOT_BEGINS_WITH',
  'ENDS_WITH',
  'NOT_ENDS_WITH',
  'CONTAINS',
  'NOT_CONTAINS',
  'MATCH_REGEXP',
  'NOT_MATCH_REGEXP',
] as const;
export const auditLogFilterOperators = [
  ...auditLogEqualityOperators,
  ...auditLogListOperators,
  ...auditLogRangeOperators,
  ...auditLogTextOperators,
] as const;

export const auditLogStringFilterFields = [
  'id',
  'time',
  'type',
  'source',
  'region',
  'partition',
  'spec_version',
  'data_content_type',
  'data_schema',
  'data_schema_version',
  'actor_username',
  'actor_email',
  'actor_source_ip',
  'actor_user_agent',
  'actor_type',
  'actor_access_key_id',
  'actor_oauth_app_id',
  'actor_oauth_app_label',
  'actor_pat_id',
  'actor_pat_label',
  'request_id',
  'event_code',
  'path',
  'errors',
  'start_time',
  'end_time',
  'login_entity_id',
  'login_type',
  'login_tpa_provider',
  'login_permission_level',
  'login_status_code',
  'login_status_message',
] as const;
export const auditLogResourceFilterFields = [
  'resource_type',
  'resource_id',
] as const;
export const auditLogFilterFields = [
  ...auditLogStringFilterFields,
  ...auditLogResourceFilterFields,
  'response_code',
  'is_success',
] as const;

export const auditLogSortOrders = ['ascending', 'descending'] as const;
export const auditLogRelativeTimeUnits = ['min', 'hr', 'days'] as const;

const auditLogMaxFilters = 5;
const auditLogMaxListItems = 100;
const auditLogMaxStringValueLength = 512;

const getAllowedAuditLogOperators = (field: string): readonly string[] => {
  if (field === 'is_success') {
    return auditLogEqualityOperators;
  }
  if (field === 'response_code') {
    return [
      ...auditLogEqualityOperators,
      ...auditLogListOperators,
      ...auditLogRangeOperators,
    ];
  }
  if ((auditLogResourceFilterFields as readonly string[]).includes(field)) {
    return [...auditLogEqualityOperators, ...auditLogListOperators];
  }
  return [
    ...auditLogEqualityOperators,
    ...auditLogListOperators,
    ...auditLogTextOperators,
  ];
};

const getAuditLogFilterValueSchema = (field: string, operator: string) => {
  const valueSchema: Schema =
    field === 'response_code'
      ? number().strict().integer().required('Filter value is required.')
      : field === 'is_success'
        ? boolean().strict().required('Filter value is required.')
        : string()
            .strict()
            .max(
              auditLogMaxStringValueLength,
              `Filter value must be ${auditLogMaxStringValueLength} characters or less.`,
            )
            .required('Filter value is required.');

  if ((auditLogListOperators as readonly string[]).includes(operator)) {
    return array()
      .of(valueSchema)
      .min(1, 'Filter value list must contain at least one item.')
      .max(
        auditLogMaxListItems,
        `Filter value list must contain ${auditLogMaxListItems} items or less.`,
      )
      .required('Filter value is required.');
  }

  return valueSchema;
};

const auditLogFilterSchema = object({
  field: string()
    .oneOf(auditLogFilterFields, 'Invalid filter field.')
    .required('Filter field is required.'),
  operator: string()
    .required('Filter operator is required.')
    .when('field', ([field], schema) =>
      schema.oneOf(
        getAllowedAuditLogOperators(field),
        'Operator is not allowed for this filter field.',
      ),
    ),
  value: mixed()
    .required('Filter value is required.')
    .when(['field', 'operator'], ([field, operator]) =>
      getAuditLogFilterValueSchema(field, operator),
    ),
}).exact('Filter contains unknown fields.');

const MS_IN_MINUTE = 60 * 1000;
const MS_IN_DAY = 24 * 60 * MS_IN_MINUTE;
const auditLogTimeUnitInMs: Record<string, number> = {
  min: MS_IN_MINUTE,
  hr: 60 * MS_IN_MINUTE,
  days: MS_IN_DAY,
} satisfies Record<(typeof auditLogRelativeTimeUnits)[number], number>;
const auditLogMaxSyncWindowDays = 7;

const relativeTimeDurationSchema = object({
  unit: string()
    .oneOf(auditLogRelativeTimeUnits, 'Invalid time unit.')
    .required('Time unit is required.'),
  value: number()
    .strict()
    .integer('Time value must be an integer.')
    .min(1, 'Time value must be at least 1.')
    .required('Time value is required.'),
})
  .exact('Relative time duration contains unknown fields.')
  .default(undefined);

const absoluteTimeDurationSchema = object({
  start: string().strict().required('Start time is required.'),
  end: string().strict().required('End time is required.'),
})
  .exact('Absolute time duration contains unknown fields.')
  .default(undefined);

const getAuditLogTimeWindowMs = (
  relative?: { unit: string; value: number },
  absolute?: { end: string; start: string },
) => {
  if (relative) {
    return relative.value * (auditLogTimeUnitInMs[relative.unit] ?? 0);
  }
  if (absolute) {
    if (
      typeof absolute.start !== 'string' ||
      typeof absolute.end !== 'string'
    ) {
      return 0;
    }
    const windowMs = Date.parse(absolute.end) - Date.parse(absolute.start);
    return Number.isNaN(windowMs) ? 0 : windowMs;
  }
  return 0;
};

export const auditLogQuerySchema = object({
  is_async: boolean().strict().optional(),
  sort_order: string()
    .oneOf(auditLogSortOrders, 'Invalid sort order.')
    .optional(),
  filters: array()
    .of(auditLogFilterSchema)
    .max(
      auditLogMaxFilters,
      `A maximum of ${auditLogMaxFilters} filters is allowed.`,
    )
    .optional()
    .test(
      'resource-id-requires-resource-type',
      'A resource_id filter requires a resource_type filter.',
      (filters) =>
        !filters?.some((filter) => filter.field === 'resource_id') ||
        filters.some((filter) => filter.field === 'resource_type'),
    ),
  relative_time_duration: relativeTimeDurationSchema,
  absolute_time_duration: absoluteTimeDurationSchema,
})
  .exact('Object contains unknown fields.')
  .test(
    'exactly-one-time-duration',
    'Exactly one of relative_time_duration or absolute_time_duration must be provided.',
    (value) => !value.relative_time_duration !== !value.absolute_time_duration,
  )
  .test(
    'sync-max-time-window',
    `For synchronous queries the time window may not exceed ${auditLogMaxSyncWindowDays} days.`,
    (value) =>
      Boolean(value.is_async) ||
      getAuditLogTimeWindowMs(
        value.relative_time_duration,
        value.absolute_time_duration,
      ) <=
        auditLogMaxSyncWindowDays * MS_IN_DAY,
  );
