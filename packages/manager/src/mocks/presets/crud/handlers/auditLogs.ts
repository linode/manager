import { auditLogEventType } from '@linode/api-v4';
import { auditLogQuerySchema } from '@linode/validation';
import { DateTime } from 'luxon';
import { http, HttpResponse } from 'msw';
import { ValidationError } from 'yup';

import {
  auditLogConfigEventFactory,
  auditLogLoginEventFactory,
  auditLogQueryMetadataFactory,
} from 'src/factories';
import {
  makeErrorResponse,
  makeNotFoundResponse,
  makeResponse,
} from 'src/mocks/utilities/response';

import type {
  AuditLogEvent,
  AuditLogFilter,
  AuditLogFilterField,
  AuditLogFilterOperator,
  AuditLogQuery,
  AuditLogQueryLink,
  AuditLogQueryMetadata,
  AuditLogQueryPayload,
  AuditLogRelativeTimeUnit,
} from '@linode/api-v4';
import type { StrictResponse } from 'msw';
import type { APIErrorResponse } from 'src/mocks/utilities/response';

const AUDIT_LOG_PAGE_SIZE = 25;
const AUDIT_LOG_RESULTS_TTL_HOURS = 24;
const AUDIT_LOG_ASYNC_RETRY_AFTER_SECONDS = 2;

let mockAuditLogEvents: AuditLogEvent[] | undefined;

// ~7 days of mock audit log events, generated once per session
const getMockAuditLogEvents = () => {
  if (!mockAuditLogEvents) {
    mockAuditLogEvents = [
      ...auditLogConfigEventFactory.buildList(500),
      ...auditLogLoginEventFactory.buildList(150),
    ];
  }

  return mockAuditLogEvents;
};

type StoredAuditLogQuery = Omit<
  AuditLogQueryMetadata,
  'links' | 'page' | 'rows' | 'total_pages'
> & { events: AuditLogEvent[] };

const auditLogQueryResults = new Map<string, StoredAuditLogQuery>();

// `event_payload` flattened to the parts the filters read from
type AuditLogEventPayload = {
  data?: Record<string, any>; // event data (actor, eventcode, path, login details, ...)
  dataschema?: string;
};

const auditLogFieldGetters: Partial<
  Record<
    AuditLogFilterField,
    (event: AuditLogEvent, payload: AuditLogEventPayload) => unknown[]
  >
> = {
  id: (event) => [event.id],
  time: (event) => [event.time],
  type: (event) => [event.type],
  source: (event) => [event.source],
  is_success: (event) => [event.is_success],
  actor_username: (event) => [event.actor_username],
  actor_email: (event) => [event.actor_email],
  actor_source_ip: (event) => [event.actor_source_ip],
  actor_user_agent: (event) => [event.actor_user_agent],
  data_schema: (_, payload) => [payload.dataschema],
  actor_type: (_, { data }) => [data?.actor?.type],
  actor_access_key_id: (_, { data }) => [data?.actor?.accesskeyid],
  actor_oauth_app_id: (_, { data }) => [data?.actor?.oauthappid],
  actor_oauth_app_label: (_, { data }) => [data?.actor?.oauthapplabel],
  actor_pat_id: (_, { data }) => [data?.actor?.patid],
  actor_pat_label: (_, { data }) => [data?.actor?.patlabel],
  event_code: (_, { data }) => [data?.eventcode],
  path: (_, { data }) => [data?.path],
  errors: (_, { data }) => [data?.errors && JSON.stringify(data.errors)],
  login_type: (event, { data }) =>
    event.type === auditLogEventType.Login ? [data?.type] : [],
  login_permission_level: (_, { data }) => [data?.permissionlevel],
  login_status_code: (_, { data }) => [data?.statuscode],
  login_status_message: (_, { data }) => [data?.statusmessage],
};

const parseAuditLogEventPayload = (
  event: AuditLogEvent
): AuditLogEventPayload => {
  try {
    const envelope = JSON.parse(event.event_payload);

    return {
      data: envelope.data?.data,
      dataschema: envelope.data?.dataschema,
    };
  } catch {
    return {};
  }
};

type AuditLogPositiveOperator = Exclude<
  AuditLogFilterOperator,
  `NOT_${string}`
>;

const matchesAuditLogValue = (
  actual: unknown,
  operator: AuditLogPositiveOperator,
  expected: unknown
) => {
  if (actual === null || actual === undefined) {
    return false;
  }

  const actualString = String(actual);

  switch (operator) {
    case 'BEGINS_WITH':
      return actualString.startsWith(String(expected));
    case 'CONTAINS':
      return actualString.includes(String(expected));
    case 'ENDS_WITH':
      return actualString.endsWith(String(expected));
    case 'EQUAL':
      return actualString === String(expected);
    case 'GREATER_THAN':
      return Number(actual) > Number(expected);
    case 'IN_LIST':
      return (expected as unknown[]).some(
        (value) => String(value) === actualString
      );
    case 'LESS_THAN':
      return Number(actual) < Number(expected);
    case 'MATCH_REGEXP':
      try {
        return new RegExp(String(expected)).test(actualString);
      } catch {
        return false;
      }
  }
};

const matchesAuditLogFilter = (
  event: AuditLogEvent,
  payload: AuditLogEventPayload,
  { field, operator, value }: AuditLogFilter
) => {
  const isNegated = operator.startsWith('NOT_');
  const positiveOperator = (
    isNegated ? operator.slice(4) : operator
  ) as AuditLogPositiveOperator;
  const actualValues = auditLogFieldGetters[field]?.(event, payload) ?? [];
  const isMatch = actualValues.some((actual) =>
    matchesAuditLogValue(actual, positiveOperator, value)
  );

  return isNegated ? !isMatch : isMatch;
};

const auditLogDurationUnits: Record<
  AuditLogRelativeTimeUnit,
  'days' | 'hours' | 'minutes'
> = { days: 'days', hr: 'hours', min: 'minutes' };

const resolveAuditLogTimeRange = (payload: AuditLogQueryPayload) => {
  if (payload.absolute_time_duration) {
    return payload.absolute_time_duration;
  }

  const { unit, value } = payload.relative_time_duration!;
  const end = DateTime.utc();
  const durationUnit = auditLogDurationUnits[unit];

  return {
    end: end.toISO(),
    start: end.minus({ [durationUnit]: value }).toISO(),
  };
};

const buildAuditLogQueryPage = (
  token: string,
  query: StoredAuditLogQuery,
  page: number
): AuditLogQuery => {
  const { events, ...metadata } = query;
  const totalPages = Math.max(
    1,
    Math.ceil(events.length / AUDIT_LOG_PAGE_SIZE)
  );
  const data = events.slice(
    (page - 1) * AUDIT_LOG_PAGE_SIZE,
    page * AUDIT_LOG_PAGE_SIZE
  );
  const makeLink = (
    rel: AuditLogQueryLink['rel'],
    linkPage: number
  ): AuditLogQueryLink => ({
    allow: ['GET'],
    href: `/v4/monitor/audit-logs/queries/${token}?page=${linkPage}`,
    rel,
  });

  return {
    data,
    metadata: auditLogQueryMetadataFactory.build({
      ...metadata,
      links: [
        makeLink('first', 1),
        ...(page > 1 ? [makeLink('previous', page - 1)] : []),
        makeLink('self', page),
        ...(page < totalPages ? [makeLink('next', page + 1)] : []),
        makeLink('last', totalPages),
      ],
      page,
      rows: data.length,
      total_pages: totalPages,
    }),
  };
};

export const getAuditLogs = () => [
  http.post(
    '*/monitor/audit-logs/queries',
    async ({ request }): Promise<Response> => {
      const payload: AuditLogQueryPayload = await request.clone().json();

      try {
        await auditLogQuerySchema.validate(payload, { abortEarly: false });
      } catch (error) {
        if (error instanceof ValidationError) {
          const errors = error.inner.length ? error.inner : [error];

          return makeResponse<APIErrorResponse>(
            {
              errors: errors.map(({ message, path }) => ({
                field: path || undefined,
                reason: message,
              })),
            },
            400
          );
        }

        throw error;
      }

      const timeRange = resolveAuditLogTimeRange(payload);
      const start = DateTime.fromISO(timeRange.start).toMillis();
      const end = DateTime.fromISO(timeRange.end).toMillis();
      const sortDirection = payload.sort_order === 'ascending' ? 1 : -1;

      const events = getMockAuditLogEvents()
        .filter((event) => {
          const time = DateTime.fromISO(event.time).toMillis();

          if (time < start || time >= end) {
            return false;
          }

          const eventPayload = parseAuditLogEventPayload(event);

          return (payload.filters ?? []).every((filter) =>
            matchesAuditLogFilter(event, eventPayload, filter)
          );
        })
        .sort(
          (a, b) =>
            sortDirection *
            (DateTime.fromISO(a.time).toMillis() -
              DateTime.fromISO(b.time).toMillis())
        );

      const requestTime = DateTime.utc();
      const token = `v1.${crypto.randomUUID()}`;

      auditLogQueryResults.set(token, {
        events,
        eviction_time: requestTime
          .plus({ hours: AUDIT_LOG_RESULTS_TTL_HOURS })
          .toISO(),
        request_time: requestTime.toISO(),
        time_range: timeRange,
        total_rows: events.length,
      });

      if (payload.is_async) {
        return new HttpResponse(null, {
          headers: {
            Location: `/v4/monitor/audit-logs/queries/${token}`,
            'Retry-After': String(AUDIT_LOG_ASYNC_RETRY_AFTER_SECONDS),
          },
          status: 303,
        });
      }

      return makeResponse(
        buildAuditLogQueryPage(token, auditLogQueryResults.get(token)!, 1)
      );
    }
  ),
];

export const getAuditLogsPage = () => [
  http.get(
    '*/monitor/audit-logs/queries/:token',
    async ({
      params,
      request,
    }): Promise<StrictResponse<APIErrorResponse | AuditLogQuery>> => {
      const token = String(params.token);
      const query = auditLogQueryResults.get(token);

      if (!query) {
        return makeNotFoundResponse();
      }

      if (DateTime.fromISO(query.eviction_time) <= DateTime.utc()) {
        auditLogQueryResults.delete(token);

        return makeErrorResponse(
          'Query results have expired. Submit the query again.',
          410
        );
      }

      const page = Number(new URL(request.url).searchParams.get('page') ?? 1);
      const totalPages = Math.max(
        1,
        Math.ceil(query.events.length / AUDIT_LOG_PAGE_SIZE)
      );

      if (!Number.isInteger(page) || page < 1 || page > totalPages) {
        return makeErrorResponse(
          `Page must be an integer between 1 and ${totalPages}.`,
          400
        );
      }

      return makeResponse(buildAuditLogQueryPage(token, query, page));
    }
  ),
];
