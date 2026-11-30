import { auditLogEventType } from '@linode/api-v4';
import { Factory } from '@linode/utilities';
import { DateTime } from 'luxon';

import type {
  AuditLogEvent,
  AuditLogQuery,
  AuditLogQueryMetadata,
} from '@linode/api-v4';

const MOCK_AUDIT_LOG_ACCOUNT = '7F3A9C21-4B8D-4E2F-A1C6D9E8B7F05A34';

const buildAuditLogEventPayload = (
  data: Record<string, unknown>,
  auditEvent: Record<string, unknown> = {}
) =>
  JSON.stringify({
    account: MOCK_AUDIT_LOG_ACCOUNT,
    data: {
      account: MOCK_AUDIT_LOG_ACCOUNT,
      data,
      ...auditEvent,
    },
  });

const auditLogActors = [
  {
    email: 'jane.doe@example.com',
    source_ip: '203.0.113.42',
    user_agent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36',
    username: 'jane_doe',
  },
  {
    email: 'ci.deployer@example.com',
    source_ip: '198.51.100.17',
    user_agent: 'terraform-provider-linode/2.29.1',
    username: 'ci_deployer',
  },
  {
    email: 'john.smith@example.com',
    source_ip: '192.0.2.85',
    user_agent: 'linode-cli/5.56.2',
    username: 'john_smith',
  },
];

const auditLogConfigOperations = [
  {
    authorization: 'reboot_linode',
    event_code: 'post-reboot-linode-instance',
    path: (id: number) => `/v4/linode/instances/${id}/reboot`,
  },
  {
    authorization: 'delete_linode',
    event_code: 'delete-linode-instance',
    path: (id: number) => `/v4/linode/instances/${id}`,
  },
  {
    authorization: 'update_firewall',
    event_code: 'put-firewall-rules',
    path: (id: number) => `/v4/networking/firewalls/${id}/rules`,
  },
  {
    authorization: 'create_volume',
    event_code: 'post-volume',
    path: () => '/v4/volumes',
  },
];

const auditLogEventBase = {
  id: Factory.each(() => crypto.randomUUID()),
  time: Factory.each((seq) =>
    DateTime.utc()
      .minus({ minutes: seq * 17 })
      .toISO()
  ),
  actor_username: Factory.each(
    (seq) => auditLogActors[seq % auditLogActors.length].username
  ),
  actor_email: Factory.each(
    (seq) => auditLogActors[seq % auditLogActors.length].email
  ),
  actor_source_ip: Factory.each(
    (seq) => auditLogActors[seq % auditLogActors.length].source_ip
  ),
  actor_user_agent: Factory.each(
    (seq) => auditLogActors[seq % auditLogActors.length].user_agent
  ),
  is_success: Factory.each((seq) => seq % 5 !== 0),
  event_payload: '',
};

export const auditLogConfigEventFactory =
  Factory.Sync.makeFactory<AuditLogEvent>({
    ...auditLogEventBase,
    source: '/service/linode',
    type: auditLogEventType.Config,
  }).withDerivation('event_payload', (event, seq) => {
    const operation =
      auditLogConfigOperations[seq % auditLogConfigOperations.length];
    const resourceId = 99620000 + seq;

    return buildAuditLogEventPayload({
      actor: {
        accesskeyid: null,
        email: event.actor_email,
        oauthappid: null,
        oauthapplabel: null,
        patid: 12345678,
        patlabel: null,
        sourceip: event.actor_source_ip,
        type: 'user',
        useragent: event.actor_user_agent,
        username: event.actor_username,
      },
      authorization: { [operation.authorization]: event.is_success },
      errors: event.is_success ? null : [{ reason: 'Unauthorized' }],
      eventcode: operation.event_code,
      path: `https://api.linode.com${operation.path(resourceId)}`,
    });
  });

export const auditLogLoginEventFactory =
  Factory.Sync.makeFactory<AuditLogEvent>({
    ...auditLogEventBase,
    actor_user_agent: 'browser: Chrome platform: Windows',
    source: '/service/auth',
    time: Factory.each((seq) =>
      DateTime.utc()
        .minus({ minutes: seq * 61 + 7 })
        .toISO()
    ),
    type: auditLogEventType.Login,
  }).withDerivation('event_payload', (event) =>
    buildAuditLogEventPayload(
      {
        account: MOCK_AUDIT_LOG_ACCOUNT,
        accountid: 1234567,
        email: event.actor_email,
        issuccess: event.is_success,
        permissionlevel: 'unrestricted',
        sourceip: event.actor_source_ip,
        statuscode: event.is_success ? 'succeeded' : 'failed',
        statusmessage: event.is_success
          ? 'Login succeeded'
          : 'Invalid username or password',
        type: 'direct',
        useragent: event.actor_user_agent,
        username: event.actor_username,
      },
      {
        dataschema:
          'https://akamai.com/jsonschema/audit.login/service/login/v1/login.json',
      }
    )
  );

export const auditLogQueryMetadataFactory =
  Factory.Sync.makeFactory<AuditLogQueryMetadata>({
    eviction_time: Factory.each(() => DateTime.utc().plus({ days: 1 }).toISO()),
    links: [],
    page: 1,
    request_time: Factory.each(() => DateTime.utc().toISO()),
    rows: 0,
    time_range: Factory.each(() => ({
      end: DateTime.utc().toISO(),
      start: DateTime.utc().minus({ days: 1 }).toISO(),
    })),
    total_pages: 1,
    total_rows: 0,
  });

export const auditLogQueryFactory = Factory.Sync.makeFactory<AuditLogQuery>({
  data: Factory.each(() => [
    ...auditLogConfigEventFactory.buildList(2),
    auditLogLoginEventFactory.build(),
  ]),
  metadata: Factory.each(() =>
    auditLogQueryMetadataFactory.build({ rows: 3, total_rows: 3 })
  ),
});
