/**
 * @deprecated
 *
 * This mocking mode is being phased out.
 * It remains available in out DEV tools for convenience and backward compatibility, it is however discouraged to add new handlers to it.
 *
 * New handlers should be added to the CRUD baseline preset instead (ex: src/mocks/presets/crud/handlers/linodes.ts) which support a much more dynamic data mocking.
 */
import { getStorage } from '@akamai/compute-ui-core/browser';
import {
  acceleratedTypeFactory,
  accountAvailabilityFactory,
  accountBetaFactory,
  betaFactory,
  dedicatedTypeFactory,
  gpuTypeAdaFactory,
  gpuTypeRtxFactory,
  grantFactory,
  grantsFactory,
  linodeFactory,
  linodeIPFactory,
  linodeStatsFactory,
  linodeTransferFactory,
  linodeTypeFactory,
  newlyGeneratedSharegroupTokenFactory,
  nodeBalancerConfigFactory,
  nodeBalancerConfigNodeFactory,
  nodeBalancerFactory,
  pickRandom,
  premiumTypeFactory,
  profileFactory,
  regionAvailabilityFactory,
  regions,
  securityQuestionsFactory,
  sharegroupFactory,
  sharegroupTokenFactory,
} from '@linode/utilities';
import { DateTime } from 'luxon';
import { http, HttpResponse } from 'msw';

import { MOCK_THEME_STORAGE_KEY } from 'src/dev-tools/ThemeSelector';
import {
  // abuseTicketNotificationFactory,
  accountFactory,
  accountMaintenanceFactory,
  accountTransferFactory,
  alertDimensionsFactory,
  alertFactory,
  alertRulesFactory,
  appTokenFactory,
  blockStorageMetricCriteria,
  blockStorageMetricRules,
  contactFactory,
  credentialFactory,
  creditPaymentResponseFactory,
  dashboardFactory,
  databaseConnectionPoolFactory,
  databaseEngineFactory,
  databaseFactory,
  databaseInstanceFactory,
  databaseTypeFactory,
  dimensionFilterFactory,
  domainFactory,
  domainRecordFactory,
  entitiesFactory,
  entityTransferFactory,
  eventFactory,
  firewallDeviceFactory,
  firewallEntityfactory,
  firewallFactory,
  firewallMetricDefinitionsResponse,
  firewallMetricRulesFactory,
  firewallNodebalancerMetricCriteria,
  firewallPrefixListFactory,
  firewallRuleFactory,
  firewallRuleSetFactory,
  firewallRulesFactory,
  imageFactory,
  incidentResponseFactory,
  inferenceMetricCriteria,
  invoiceFactory,
  invoiceItemFactory,
  kubeEndpointFactory,
  kubeLinodeFactory,
  kubernetesAPIResponse,
  kubernetesVersionFactory,
  linodeConfigFactory,
  linodeDiskFactory,
  lkeEnterpriseTypeFactory,
  lkeHighAvailabilityTypeFactory,
  lkeStandardAvailabilityTypeFactory,
  logsAlertMetricCriteria,
  logsMetricCriteria,
  longviewActivePlanFactory,
  longviewClientFactory,
  longviewSubscriptionFactory,
  maintenanceResponseFactory,
  makeObjectsPage,
  managedIssueFactory,
  managedLinodeSettingFactory,
  managedSSHPubKeyFactory,
  managedStatsFactory,
  monitorFactory,
  mysqlConfigResponse,
  networkLoadBalancerFactory,
  networkLoadBalancerListenerFactory,
  networkLoadBalancerMetricCriteria,
  networkLoadBalancerNodeFactory,
  nodeBalancerTypeFactory,
  nodePoolFactory,
  notificationChannelAlertsFactory,
  notificationChannelFactory,
  notificationFactory,
  objectStorageBucketAccessFactory,
  objectStorageBucketFactoryGen2,
  objectStorageKeyFactory,
  objectStorageMetricCriteria,
  objectStorageMetricRules,
  objectStorageOverageTypeFactory,
  objectStorageTypeFactory,
  paymentFactory,
  paymentMethodFactory,
  placementGroupFactory,
  platformRouteFactory,
  postgresConfigResponse,
  promoFactory,
  routeFactory,
  routeTableEntityEnvelopeFactory,
  serviceAlertFactory,
  serviceTypesFactory,
  stackScriptFactory,
  staticObjects,
  streamFactory,
  subnetFactory,
  supportReplyFactory,
  supportTicketFactory,
  tagFactory,
  valkeyConfigResponse,
  VLANFactory,
  volumeFactory,
  volumeTypeFactory,
  vpcFactory,
  widgetFactory,
} from 'src/factories';
import { accountAgreementsFactory } from 'src/factories/accountAgreements';
import { accountLoginFactory } from 'src/factories/accountLogin';
import { accountUserFactory } from 'src/factories/accountUsers';
import { LinodeKernelFactory } from 'src/factories/linodeKernel';
import { objEndpointQuotaFactory } from 'src/factories/quotas';
import {
  getObjectStorageEndpoints,
  getObjectStorageRegions,
} from 'src/mocks/presets/crud/handlers/objectStorage';

import type { PathParams } from 'msw';

const getRandomWholeNumber = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1) + min);

import { accountEntityFactory } from 'src/factories/accountEntities';
import { accountRolesFactory } from 'src/factories/accountRoles';
import { trustedDeviceFactory } from 'src/factories/devices';
import { maintenancePolicyFactory } from 'src/factories/maintenancePolicy';
import { userAccountPermissionsFactory } from 'src/factories/userAccountPermissions';
import { userEntityPermissionsFactory } from 'src/factories/userEntityPermissions';
import { userRolesFactory } from 'src/factories/userRoles';
import { SPECIAL_PREFIX_LIST_NAMES } from 'src/features/Firewalls/FirewallDetail/Rules/shared';

import type {
  AccountMaintenance,
  AlertDefinitionType,
  AlertSeverityType,
  AlertStatusType,
  CloudPulseServiceType,
  CreateAlertDefinitionPayload,
  CreateObjectStorageKeyPayload,
  Dashboard,
  Database,
  FirewallStatus,
  NotificationChannel,
  NotificationType,
  ObjectStorageEndpointTypes,
  Route,
  SecurityQuestionsPayload,
  ServiceTypesList,
  TokenRequest,
  UpdateImageRegionsPayload,
  User,
  VolumesQuota,
  VolumeStatus,
  WidgetGroup,
} from '@linode/api-v4';

export const makeResourcePage = <T>(
  e: T[],
  override: { page: number; pages: number; results?: number } = {
    page: 1,
    pages: 1,
  }
) => ({
  data: e,
  page: override.page ?? 1,
  pages: override.pages ?? 1,
  results: override.results ?? e.length,
});

const webhookNotificationChannels: NotificationChannel[] = [
  {
    alerts: {
      alert_count: 0,
      type: 'alerts-definitions',
      url: 'monitor/alert-channels/101/alerts',
    },
    channel_type: 'webhook',
    created: '2026-08-01T10:00:00',
    created_by: 'dev_user',
    details: {
      webhook: {
        authentication: { type: 'none' },
        custom_headers: [],
        data_compression: 'gzip',
        endpoint_url: 'https://hooks.example.com/alerts',
      },
    },
    id: 101,
    label: 'Webhook No Authentication',
    status: 'Enabled',
    type: 'user',
    updated: '2026-08-01T10:00:00',
    updated_by: 'dev_user',
  },
  {
    alerts: {
      alert_count: 2,
      type: 'alerts-definitions',
      url: 'monitor/alert-channels/102/alerts',
    },
    channel_type: 'webhook',
    created: '2026-08-02T10:00:00',
    created_by: 'dev_user',
    details: {
      webhook: {
        authentication: { type: 'basic' },
        custom_headers: [{ name: 'X-API-Key', value: 'mock-api-key-value' }],
        data_compression: 'none',
        endpoint_url: 'https://alerts.example.com/webhook',
      },
    },
    id: 102,
    label: 'Webhook Basic Authentication',
    status: 'Enabled',
    type: 'user',
    updated: '2026-08-03T10:00:00',
    updated_by: 'admin_user',
  },
  {
    alerts: {
      alert_count: 1,
      type: 'alerts-definitions',
      url: 'monitor/alert-channels/103/alerts',
    },
    channel_type: 'webhook',
    created: '2026-08-04T10:00:00',
    created_by: 'ops_user',
    details: {
      webhook: {
        authentication: { type: 'none' },
        custom_headers: [{ name: 'X-API-Key', value: 'mock-api-key-value' }],
        data_compression: 'gzip',
        endpoint_url: 'https://events.example.com/alert-receiver',
      },
    },
    id: 103,
    label: 'Webhook One Header',
    status: 'Enabled',
    type: 'user',
    updated: '2026-08-04T10:00:00',
    updated_by: 'ops_user',
  },
  {
    alerts: {
      alert_count: 3,
      type: 'alerts-definitions',
      url: 'monitor/alert-channels/104/alerts',
    },
    channel_type: 'webhook',
    created: '2026-08-05T10:00:00',
    created_by: 'alerts_user',
    details: {
      webhook: {
        authentication: { type: 'none' },
        custom_headers: [
          { name: 'X-API-Key', value: 'mock-api-key-value' },
          { name: 'X-Environment', value: 'development' },
          { name: 'X-Alert-Source', value: 'cloudpulse' },
        ],
        data_compression: 'gzip',
        endpoint_url: 'https://integrations.example.com/cloudpulse',
      },
    },
    id: 104,
    label: 'Webhook Multiple Headers',
    status: 'Enabled',
    type: 'user',
    updated: '2026-08-06T10:00:00',
    updated_by: 'alerts_user',
  },
  {
    alerts: {
      alert_count: 5,
      type: 'alerts-definitions',
      url: 'monitor/alert-channels/105/alerts',
    },
    channel_type: 'webhook',
    created: '2026-08-07T10:00:00',
    created_by: 'security_user',
    details: {
      webhook: {
        authentication: { type: 'basic' },
        client_certificate_details: {
          tls_hostname: 'secure-hooks.example.com',
          client_ca_certificate:
            '-----BEGIN CERTIFICATE-----\nMock CA certificate\n-----END CERTIFICATE-----',
          client_certificate:
            '-----BEGIN CERTIFICATE-----\nMock client certificate\n-----END CERTIFICATE-----',
        },
        custom_headers: [{ name: 'X-Integration', value: 'cloudpulse' }],
        data_compression: 'gzip',
        endpoint_url: 'https://secure-hooks.example.com/alerts',
      },
    },
    id: 105,
    label: 'Webhook Basic Authentication mTLS',
    status: 'Enabled',
    type: 'user',
    updated: '2026-08-08T10:00:00',
    updated_by: 'security_user',
  },
];

/**
 * Channel routing for the mocked system alerts (ids 910/911) below; updated
 * by the PUT handler so saves persist within the browser session.
 */
const systemAlertChannelIds = new Map<number, number[]>([
  [910, [900]],
  [911, [900]],
]);

const makeMockDatabase = (params: PathParams): Database => {
  const db: Record<string, boolean | number | string | undefined> = {
    engine: params.engine as 'mysql',
    id: Number(params.id),
    label: `database-${params.id}`,
    platform: 'rdbms-default',
  };

  const database = databaseFactory.build(db);

  if (database.engine === 'valkey') {
    database.oldest_restore_time = null;
    database.available_restore_times = [
      '2025-12-28T20:34:59',
      '2025-12-29T08:35:29',
      '2025-12-30T15:35:29',
    ];
  }

  // Mock a database cluster with a public VPC Configuration
  database.private_network = {
    public_access: true,
    subnet_id: 123,
    vpc_id: 10,
  };

  if (database.private_network) {
    // When a database is configured with a VPC, the primary and standby hostnames are prepended with 'private-' in the backend
    database.hosts = {
      primary: 'private-db-primary-0.b.linodeb.net',
      standby: 'private-db-standby-0.b.linodeb.net',
      /**
       * The contents of the hosts.endpoints vary based off whether the VPC has public access or not.
       * If private_network public_access is true, the endpoints should return both public and private addresses.
       * If private_network public_access is false, the endpoints should only return private addresses.
       */
      endpoints: [
        {
          role: 'primary',
          address: 'public-db-primary-0.b.linodeb.net',
          port: 3306,
          public_access: true,
        },
        {
          role: 'primary',
          address: 'private-db-primary-0.b.linodeb.net',
          port: 3306,
          public_access: false,
        },
        {
          role: 'standby',
          address: 'public-replica-db-standby-0.b.linodeb.net',
          port: 3306,
          public_access: true,
        },
        {
          role: 'standby',
          address: 'private-replica-db-standby-0.b.linodeb.net',
          port: 3306,
          public_access: false,
        },
        {
          role: 'primary-connection-pool',
          address: 'public-db-primary-0.b.linodeb.net',
          port: 15848,
          public_access: true,
        },
        {
          role: 'primary-connection-pool',
          address: 'private-db-primary-0.b.linodeb.net',
          port: 15848,
          public_access: false,
        },
      ],
    };
  }

  // Uncomment the lines below to mock a database cluster without a VPC configuration
  // database.private_network = null;
  // database.hosts = {
  //   primary: 'db-primary-0.b.linodeb.net',
  //   endpoints: [
  //     {
  //       role: 'primary',
  //       address: 'db-primary-0.b.linodeb.net',
  //       port: 3306,
  //       public_access: true,
  //     },
  //     {
  //       role: 'primary-connection-pool',
  //       address: 'public-db-primary-0.b.linodeb.net',
  //       port: 15848,
  //       public_access: true,
  //     },
  //   ],
  // };

  return database;
};

const statusPage = [
  http.get('*/api/v2/incidents*', () => {
    const response = incidentResponseFactory.build();
    return HttpResponse.json(response);
  }),
  http.get('*/api/v2/scheduled-maintenances*', () => {
    const response = maintenanceResponseFactory.build();
    return HttpResponse.json(response);
  }),
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const entityTransfers = [
  http.get('*/account/service-transfers', () => {
    const transfers1 = entityTransferFactory.buildList(10);
    const transfers2 = entityTransferFactory.buildList(10, {
      token: 'TEST123',
    });
    const transfers3 = entityTransferFactory.buildList(10, {
      token: '987TEST',
    });
    const transfer4 = entityTransferFactory.build({
      is_sender: true,
      status: 'pending',
    });
    const transfer5 = entityTransferFactory.build({
      is_sender: true,
      status: 'canceled',
    });

    const combinedTransfers = transfers1.concat(
      transfers2,
      transfers3,
      transfer4,
      transfer5
    );
    return HttpResponse.json(makeResourcePage(combinedTransfers));
  }),
  http.get('*/account/service-transfers/:transferId', () => {
    const transfer = entityTransferFactory.build();
    return HttpResponse.json(transfer);
  }),
  http.get('*/account/agreements', () =>
    HttpResponse.json(accountAgreementsFactory.build())
  ),
  http.post('*/account/service-transfers', async ({ request }) => {
    const body = await request.json();
    const payload = body as any;
    const newTransfer = entityTransferFactory.build({
      entities: payload.entities,
    });
    return HttpResponse.json(newTransfer);
  }),
  http.post('*/account/service-transfers/:transferId/accept', () => {
    return HttpResponse.json({});
  }),
  http.delete('*/account/service-transfers/:transferId', () => {
    return HttpResponse.json({});
  }),
];

const databases = [
  http.get('*/databases/instances', () => {
    const ids = Array.from({ length: 5 }, (_, i) => i + 1); // Update length to change the number of databases

    const databases = ids.map((id) => {
      return databaseInstanceFactory.build({
        id,
        label: `databases-instance-${id}`,
        engine: id === 1 ? 'mysql' : id <= 3 ? 'valkey' : 'postgresql',
        region: 'ap-west',
      });
    });
    return HttpResponse.json(makeResourcePage(databases));
  }),

  http.get('*/databases/types', () => {
    const standardTypes = [
      databaseTypeFactory.build({
        class: 'nanode',
        id: 'g6-nanode-1',
        label: `Nanode 1 GB`,
        memory: 1024,
      }),
      databaseTypeFactory.build({
        class: 'nanode',
        id: 'g6-standard-1',
        label: `Linode 2 GB`,
        memory: 2048,
      }),
      ...databaseTypeFactory.buildList(7, { class: 'standard' }),
    ];
    const dedicatedTypes = databaseTypeFactory.buildList(7, {
      class: 'dedicated',
    });

    const planSizes = [4, 8, 16, 32, 64, 96, 128, 256];
    const premiumTypes = planSizes.map((size) => {
      return databaseTypeFactory.build({
        class: 'premium',
        id: `premium-${size}`,
        label: `DBaaS - Premium ${size} GB`,
        memory: size * 1024,
      });
    });

    return HttpResponse.json(
      makeResourcePage([...standardTypes, ...dedicatedTypes, ...premiumTypes])
    );
  }),

  http.get('*/databases/engines', () => {
    const mysqlEngines = databaseEngineFactory.buildList(3);
    const postgresEngines = databaseEngineFactory.buildList(3, {
      engine: 'postgresql',
    });
    const valkeyEngines = databaseEngineFactory.buildList(3, {
      engine: 'valkey',
    });

    const combinedList = [
      ...mysqlEngines,
      ...postgresEngines,
      ...valkeyEngines,
    ];

    return HttpResponse.json(makeResourcePage(combinedList));
  }),

  http.get('*/databases/postgresql/instances/:id/connection-pools', () => {
    const connectionPools = databaseConnectionPoolFactory.buildList(5);
    // For mocking error response
    // return HttpResponse.json({ errors: [{ reason: 'Unable to retrieve connection pools' }] }, { status: 400 });
    return HttpResponse.json(makeResourcePage(connectionPools));
  }),

  http.post(
    '*/databases/postgresql/instances/:id/connection-pools',
    async ({ request }) => {
      const body = await request.json();
      const payload: any = body;

      const connectionPool = databaseConnectionPoolFactory.build({
        database: payload.database,
        label: payload.label,
        mode: payload.mode,
        size: payload.size,
        username: payload.username,
      });
      // For mocking error response
      // return HttpResponse.json(
      //   {
      //     errors: [
      //       { field: 'label', reason: 'sample error text' },
      //       { field: 'database', reason: 'sample error text' },
      //       { field: 'mode', reason: 'sample error text' },
      //       { field: 'size', reason: 'sample error text' },
      //       { field: 'username', reason: 'sample error text' },
      //     ],
      //   },
      //   { status: 400 }
      // );
      return HttpResponse.json(connectionPool);
    }
  ),

  http.put(
    '*/databases/postgresql/instances/:id/connection-pools/:label',
    async ({ request }) => {
      const body = await request.json();
      const payload: any = body;

      const connectionPool = databaseConnectionPoolFactory.build({
        database: payload.database,
        label: payload.label,
        mode: payload.mode,
        size: payload.size,
        username: payload.username,
      });
      return HttpResponse.json(connectionPool);
    }
  ),

  http.get('*/databases/:engine/instances/:id', ({ params }) => {
    const database = makeMockDatabase({ ...params });
    return HttpResponse.json(database);
  }),

  http.put('*/databases/:engine/instances/:id', ({ params }) => {
    const database = makeMockDatabase({ ...params });
    return HttpResponse.json(database);
  }),

  http.get('*/databases/:engine/instances/:databaseId/credentials', () => {
    return HttpResponse.json({
      password: 'password123',
      username: 'lnroot',
    });
  }),

  http.get('*/databases/:engine/instances/:databaseId/ssl', () => {
    return HttpResponse.json({
      certificate: 'testcertificate',
      public_key: 'testkey',
    });
  }),

  http.post('*/databases/:engine/instances', async ({ params, request }) => {
    const body = await request.json();
    const payload: any = body;
    return HttpResponse.json({
      ...databaseFactory.build({
        engine: params.engine as 'mysql',
        label: payload?.label ?? 'Database',
      }),
    });
  }),

  http.post(
    '*/databases/:engine/instances/:databaseId/credentials/reset',
    () => {
      return HttpResponse.json({});
    }
  ),

  http.put(
    '*/databases/mysql/instances/:databaseId',
    async ({ params, request }) => {
      const reqBody = await request.json();
      const id = Number(params.databaseId);
      const body = reqBody as any;
      return HttpResponse.json({ ...databaseFactory.build({ id }), ...body });
    }
  ),

  http.delete('*/databases/mysql/instances/:databaseId', () => {
    return HttpResponse.json({});
  }),

  http.post('*/databases/:engine/instances/:databaseId/suspend', () => {
    return HttpResponse.json({});
  }),

  http.post('*/databases/:engine/instances/:databaseId/resume', () => {
    return HttpResponse.json({});
  }),
  http.get('*/databases/:engine/config', ({ params }) => {
    const { engine } = params as { engine: string };
    if (engine === 'mysql') {
      return HttpResponse.json(mysqlConfigResponse);
    }
    if (engine === 'postgresql') {
      return HttpResponse.json(postgresConfigResponse);
    }
    if (engine === 'valkey') {
      return HttpResponse.json(valkeyConfigResponse);
    }

    return HttpResponse.json(mysqlConfigResponse);
  }),
];

const addedRoutes: Route[] = [];

// VPCs for testing IPv6 destination validation in Create Route Drawer.
const ipv6ValidationVPCs = [
  {
    ...vpcFactory.build({
      id: 50587,
      label: 'vpc-ipv4-only',
      ipv4: [{ range: '10.0.0.0/8' }],
      route_tables: [
        routeTableEntityEnvelopeFactory.build({
          id: 100,
          label: 'main',
          url: '/networking/routetables/100',
        }),
      ],
    }),
    ipv6: null,
  },
  vpcFactory.build({
    id: 50588,
    label: 'vpc-dual-stack',
    ipv4: [{ range: '10.0.0.0/8' }],
    ipv6: [{ range: 'fd00:1234::/48' }],
    route_tables: [
      routeTableEntityEnvelopeFactory.build({
        id: 100,
        label: 'main',
        url: '/networking/routetables/100',
      }),
    ],
  }),
];

const vpc = [
  http.get('*/v4beta/vpcs', () => {
    const vpcsWithSubnet1 = vpcFactory.buildList(5, {
      subnets: subnetFactory.buildList(Math.floor(Math.random() * 10) + 1),
    });
    const vpcsWithSubnet2 = vpcFactory.buildList(5, {
      region: 'eu-west',
      subnets: subnetFactory.buildList(Math.floor(Math.random() * 20) + 1),
    });
    const vpcsWithoutSubnet = vpcFactory.buildList(20);
    return HttpResponse.json(
      makeResourcePage([
        ...ipv6ValidationVPCs,
        ...vpcsWithSubnet1,
        ...vpcsWithSubnet2,
        ...vpcsWithoutSubnet,
      ])
    );
  }),
  http.get('*/v4beta/vpcs/:vpcId', ({ params }) => {
    const testVPC = ipv6ValidationVPCs.find(
      (vpc) => vpc.id === Number(params.vpcId)
    );
    if (testVPC) {
      return HttpResponse.json(testVPC);
    }

    return HttpResponse.json(
      vpcFactory.build({
        description: `VPC for webserver and database. VPC for webserver and database. VPC for webserver and database. VPC for webserver and database. VPC for webserver VPC for webserver VPC for webserver VPC for webserver VPC for webserver.VPC for webserver and database!!! VPC`,
        subnets: subnetFactory.buildList(Math.floor(Math.random() * 10) + 1),
        route_tables: [
          routeTableEntityEnvelopeFactory.build({
            id: 100,
            label: 'main',
            url: '/networking/routetables/100',
          }),
        ],
      })
    );
  }),
  http.get('*/v4beta/vpcs/:vpcId/subnets', () => {
    /* Uncomment to the code below to mock a subnet with assignedDatabases that can be found in the GET database instances call */
    // const ids = Array.from({ length: 5 }, (_, i) => i + 1); // Update length to change the number of assigned databases
    // const assignedDatabases = ids.map((id) => {
    //   return subnetAssignedDatabaseDataFactory.build({
    //     id,
    //   });
    // });
    // const mockSubnet = subnetFactory.build({ databases: assignedDatabases });
    // return HttpResponse.json(makeResourcePage([mockSubnet]));
    return HttpResponse.json(makeResourcePage(subnetFactory.buildList(30)));
  }),
  http.delete('*/v4beta/vpcs/:vpcId/subnets/:subnetId', () => {
    return HttpResponse.json({});
  }),
  http.delete('*/v4beta/vpcs/:vpcId', () => {
    return HttpResponse.json({});
  }),
  http.put('*/v4beta/vpcs/:vpcId', () => {
    return HttpResponse.json(vpcFactory.build({ description: 'testing' }));
  }),
  http.get('*/v4beta/vpcs/:vpcID', ({ params }) => {
    const id = Number(params.id);
    return HttpResponse.json(vpcFactory.build({ id }));
  }),
  http.post('*/v4beta/vpcs', async ({ request }) => {
    const body = await request.json();
    const vpc = vpcFactory.build({ ...(body as any) });
    return HttpResponse.json(vpc);
  }),
  http.post('*/v4beta/vpcs/:vpcId/subnets', async ({ request }) => {
    const body = await request.json();
    const subnet = subnetFactory.build({ ...(body as any) });
    return HttpResponse.json(subnet);
  }),

  http.get('*/v4beta/vpcs/:vpcId/ips', () =>
    HttpResponse.json(
      makeResourcePage([
        {
          active: true,
          address: '10.0.0.2',
          config_id: null,
          interface_id: 123,
          linode_id: 1,
        },
        {
          active: true,
          address: '10.0.0.3',
          config_id: null,
          interface_id: 124,
          linode_id: 2,
        },
        {
          active: true,
          address: '10.0.0.4',
          config_id: null,
          interface_id: 125,
          linode_id: 3,
        },
        {
          active: true,
          address: '10.0.0.5',
          config_id: null,
          interface_id: 126,
          linode_id: 1,
        },
        {
          active: true,
          address: '10.0.0.6',
          config_id: 456,
          interface_id: 127,
          linode_id: 4,
        },
      ])
    )
  ),

  http.get('*/v4beta/networking/routetables/:tableId/routes', ({ request }) => {
    const filter = JSON.parse(request.headers.get('x-filter') || '{}');
    const routes = [
      platformRouteFactory.build({
        id: 1000,
        label: 'vpc-top-level',
      }),
      routeFactory.build({
        description: 'Route to a Linode VPC interface',
        destination: '172.16.0.0/24',
        label: 'to-interface',
        nexthop: 123,
        nexthop_label: 'my-linode',
        nexthop_type: 'interface_id',
        protected: true,
      }),
      ...Array.from({ length: 9 }, (_, index) =>
        routeFactory.build({
          destination: `192.0.${index + 2}.0/24`,
          label: `quota-test-${index + 1}`,
          nexthop: 123,
          nexthop_type: 'interface_id',
        })
      ),
      routeFactory.build({
        destination: '11.0.0.0/8',
        label: 'ecmp-interface-test',
        nexthop: 124,
        nexthop_type: 'interface_id',
        ip_prefix_is_managed: false,
        nexthop_is_managed: false,
      }),
      routeFactory.build({
        destination: '12.0.0.0/8',
        label: 'ecmp-vpn-1',
        nexthop: 3215,
        nexthop_label: 'vpn-gateway-1',
        nexthop_type: 'vpn_gateway_id',
        ip_prefix_is_managed: false,
        nexthop_is_managed: false,
      }),
      routeFactory.build({
        destination: '12.0.0.0/8',
        label: 'ecmp-vpn-2',
        nexthop: 3216,
        nexthop_label: 'vpn-gateway-2',
        nexthop_type: 'vpn_gateway_id',
        ip_prefix_is_managed: false,
        nexthop_is_managed: false,
      }),
      routeFactory.build({
        destination: '14.1.0.0/16',
        label: 'overlap-test',
        nexthop: 125,
        nexthop_type: 'interface_id',
        ip_prefix_is_managed: false,
        nexthop_is_managed: false,
      }),
      routeFactory.build({
        description: 'Route to a VPN gateway',
        destination: '192.168.0.0/16',
        label: 'to-vpn-gateway',
        metric: 1,
        nexthop: 456,
        nexthop_label: 'my-vpn-gateway',
        nexthop_is_managed: false,
        nexthop_type: 'vpn_gateway_id',
      }),
      routeFactory.build({
        description: 'Drop traffic to this range',
        destination: '203.0.113.0/24',
        label: 'blackhole',
        metric: 2,
        nexthop: null,
        nexthop_label: null,
        nexthop_is_managed: true,
        nexthop_type: 'blackhole',
      }),
      routeFactory.build({
        description: 'Default route to the internet gateway',
        destination: '0.0.0.0/0',
        label: 'default-internet',
        metric: 3,
        nexthop: null,
        nexthop_is_managed: true,
        nexthop_label: null,
        nexthop_type: 'internet_gateway',
      }),
    ];
    const matchesSearch = (route: Route) =>
      !filter['+or'] ||
      filter['+or'].some(
        (condition: Record<string, unknown>) =>
          (condition.nexthop_type !== undefined &&
            route.nexthop_type === condition.nexthop_type) ||
          (['label', 'destination'] as const).some((field) => {
            const contains = (
              condition[field] as undefined | { '+contains': string }
            )?.['+contains'];
            return (
              contains !== undefined &&
              route[field].toLowerCase().includes(contains.toLowerCase())
            );
          })
      );
    const filteredRoutes = routes.filter(
      (route) =>
        (filter.nexthop_is_managed === undefined ||
          route.nexthop_is_managed === filter.nexthop_is_managed) &&
        (filter.nexthop_type === undefined ||
          route.nexthop_type === filter.nexthop_type) &&
        matchesSearch(route)
    );
    if (filter['+order_by'] === 'label') {
      filteredRoutes.sort((a, b) =>
        filter['+order'] === 'desc'
          ? b.label.localeCompare(a.label)
          : a.label.localeCompare(b.label)
      );
    }
    return HttpResponse.json(
      makeResourcePage([...filteredRoutes, ...addedRoutes])
    );
  }),
  http.post(
    '*/v4beta/networking/routetables/:tableId/routes',
    async ({ request }) => {
      const payload = await request.json();

      const newRoute = routeFactory.build({
        ...(payload as object),
      });

      addedRoutes.push(newRoute);

      return HttpResponse.json(newRoute, { status: 201 });
    }
  ),
  http.get('*/v4beta/regions/vpc-availability', () => {
    return HttpResponse.json({
      data: [
        {
          region: 'ap-west',
          available: true,
          available_ipv6_prefix_lengths: [],
        },
        {
          region: 'in-maa',
          available: true,
          available_ipv6_prefix_lengths: [52],
        },
        {
          region: 'us-southeast',
          available: true,
          available_ipv6_prefix_lengths: [48, 52],
        },
      ],
      page: 1,
      pages: 1,
      results: 3,
    });
  }),
];

const iam = [
  http.get('*/iam/role-permissions', () => {
    return HttpResponse.json(accountRolesFactory.build());
  }),
  http.get('*/iam/users/:username/role-permissions', () => {
    return HttpResponse.json(userRolesFactory.build());
  }),
  http.get('*/iam/users/:username/permissions/:entity_type/:entity_id', () => {
    return HttpResponse.json(userEntityPermissionsFactory);
  }),
  http.get('*/v4*/iam/users/:username/permissions/account', () => {
    return HttpResponse.json(userAccountPermissionsFactory);
  }),
];

const entities = [
  http.get('*/v4*/entities', () => {
    const entity1 = accountEntityFactory.buildList(10, {
      type: 'linode',
    });
    const entity2 = accountEntityFactory.build({
      type: 'image',
    });
    const entity3 = accountEntityFactory.build({
      id: 1,
      label: 'firewall-1',
      type: 'firewall',
    });
    const entities = [...entity1, entity2, entity3];

    return HttpResponse.json(makeResourcePage(entities));
  }),
];

const netLoadBalancers = [
  http.get('*/v4beta/netloadbalancers', () => {
    const nlbWithListener1 = networkLoadBalancerFactory.buildList(5, {
      listeners: networkLoadBalancerListenerFactory.buildList(
        Math.floor(Math.random() * 10) + 1
      ),
    });
    const nlbWithListener2 = networkLoadBalancerFactory.buildList(5, {
      region: 'eu-west',
      lke_cluster: {
        id: 1,
        label: 'lke-e-123',
        type: 'lkecluster',
        url: 'v4/lke/clusters/1',
      },
      listeners: networkLoadBalancerListenerFactory.buildList(
        Math.floor(Math.random() * 20) + 1
      ),
    });
    const nlbWithoutListener = networkLoadBalancerFactory.buildList(20);
    return HttpResponse.json(
      makeResourcePage([
        ...nlbWithListener1,
        ...nlbWithListener2,
        ...nlbWithoutListener,
      ])
    );
  }),
  http.get('*/v4beta/netloadbalancers/:id', () => {
    return HttpResponse.json(
      networkLoadBalancerFactory.build({
        lke_cluster: {
          id: 1,
          label: 'lke-e-123',
          type: 'lkecluster',
          url: 'v4/lke/clusters/1',
        },
        listeners: networkLoadBalancerListenerFactory.buildList(
          Math.floor(Math.random() * 10) + 1
        ),
      })
    );
  }),
  http.get('*/v4beta/netloadbalancers/:id/listeners', () => {
    return HttpResponse.json(
      makeResourcePage(networkLoadBalancerListenerFactory.buildList(30))
    );
  }),
  http.get('*/v4beta/netloadbalancers/:id/listeners/:listenerId', () => {
    return HttpResponse.json(networkLoadBalancerListenerFactory.build());
  }),
  http.get(
    '*/v4beta/netloadbalancers/:id/listeners/:listenerId/nodes',
    async () => {
      await sleep(1000);
      return HttpResponse.json(
        makeResourcePage(networkLoadBalancerNodeFactory.buildList(30))
      );
    }
  ),
];

const marketplace = [
  http.post('*/v4beta/marketplace/referral', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
];

const nanodeType = linodeTypeFactory.build({ id: 'g6-nanode-1' });
const standardTypes = linodeTypeFactory.buildList(7);
const dedicatedTypes = dedicatedTypeFactory.buildList(7);
const gpuTypesAda = gpuTypeAdaFactory.buildList(7);
const gpuTypesRX = gpuTypeRtxFactory.buildList(7);
const premiumTypes = [
  ...premiumTypeFactory.buildList(6),
  linodeTypeFactory.build({
    class: 'premium',
    disk: 10240000,
    id: 'g8-premium-128-ht',
    label: 'Premium HT 512 GB',
    memory: 524288,
    network_out: 40000,
    price: {
      hourly: 7.0,
      monthly: 5040.0,
    },
    transfer: 24000,
    vcpus: 128,
  }),
];
const acceleratedType = acceleratedTypeFactory.buildList(7);
const monthlyBillingSupportedTypes = [
  dedicatedTypeFactory.build({
    price: { hourly: 0.105, monthly: 75 },
    label:
      'Dedicated with monthly and hourly value (Monthly billing supported)',
  }),
  dedicatedTypeFactory.build({
    price: { hourly: 0.105, monthly: null },
    label: 'Dedicated with hourly value only (Monthly billing supported)',
  }),
];
const hourlyBillingSupportedTypes = [
  // Note: These types of plans should be included in LD flag ComputePricing -> activeBillingPlanMatchers
  gpuTypeAdaFactory.build({
    price: { hourly: 0.0879, monthly: null },
    label: 'RTX4000 Ada (Hourly Billing Supported)',
  }),
  gpuTypeRtxFactory.build({
    price: { hourly: 2.0, monthly: null },
    label: 'Dedicated 32 GB + RTX6000 GPU (Hourly Billing Supported)',
  }),
  linodeTypeFactory.build({
    id: 'g8-dedicated-256-64-hourly',
    label: 'G8 Dedicated 256x64 (Hourly Billing Supported)',
    price: { hourly: 1.68, monthly: null },
  }),
];

const proxyAccountUser = accountUserFactory.build({
  email: 'delegate@delegate.com',
  last_login: null,
  user_type: 'delegate',
  username: 'delegateUsername',
});
const parentAccountUser = accountUserFactory.build({
  email: 'parent@acme.com',
  last_login: null,
  restricted: false,
  user_type: 'parent',
  username: 'ParentUser',
});
const childAccountUser = accountUserFactory.build({
  email: 'child@linode.com',
  last_login: null,
  restricted: false,
  user_type: 'child',
  username: 'ChildUser',
});
const parentAccountNonAdminUser = accountUserFactory.build({
  email: 'account@linode.com',
  last_login: null,
  restricted: false,
  username: 'NonAdminUser',
});

export const handlers = [
  ...iam,
  http.get('*/profile', () => {
    const profile = profileFactory.build({
      restricted: false,
      // Parent/Child: switch the `user_type` depending on what account view you need to mock.
      user_type: 'parent',
      // PLACEMENT GROUPS TESTING - Permissions and Grants:
      // Uncomment the two lines below: This is important! The grants endpoint is only called for restricted users.
      // restricted: true,
      // user_type: 'default',
    });
    return HttpResponse.json(profile, {
      headers: {
        'X-Customer-UUID': '51C68049-266E-451B-80ABFC92B5B9D576',
      },
    });
  }),

  http.put('*/profile', async ({ request }) => {
    const body = await request.json();

    return HttpResponse.json({ ...profileFactory.build(), ...(body as any) });
  }),
  http.get('*/profile/grants', () => {
    // PLACEMENT GROUPS TESTING - Permissions and Grants
    return HttpResponse.json(
      grantsFactory.build({ global: { add_linodes: false } })
    );
  }),
  http.get('*/profile/apps', () => {
    const tokens = appTokenFactory.buildList(30);
    return HttpResponse.json(makeResourcePage(tokens));
  }),
  http.post('*/profile/phone-number', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
  http.post('*/profile/phone-number/verify', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
  http.delete('*/profile/phone-number', () => {
    return HttpResponse.json({});
  }),
  http.get('*/profile/security-questions', () => {
    return HttpResponse.json(securityQuestionsFactory.build());
  }),
  http.post<any, SecurityQuestionsPayload>(
    '*/profile/security-questions',
    async ({ request }) => {
      const body = await request.json();

      return HttpResponse.json(body);
    }
  ),
  http.get('*/regions', async () => {
    return HttpResponse.json(makeResourcePage(regions));
  }),
  http.get<{ id: string }>('*/v4/images/:id', ({ params }) => {
    const distributedImage = imageFactory.build({
      capabilities: ['cloud-init', 'distributed-sites'],
      id: 'private/distributed-image',
      label: 'distributed-image',
      regions: [{ region: 'us-east', status: 'available' }],
    });

    if (params.id === distributedImage.id) {
      return HttpResponse.json(distributedImage);
    }

    return HttpResponse.json(imageFactory.build());
  }),
  http.get('*/images', async ({ request }) => {
    const filter = request.headers.get('x-filter');

    if (filter?.includes('manual')) {
      const images = [
        imageFactory.build({
          capabilities: ['distributed-sites'],
          regions: [{ region: 'us-east', status: 'available' }],
          type: 'manual',
        }),
        imageFactory.build({ capabilities: [], regions: [], type: 'manual' }),
        imageFactory.build({
          capabilities: ['distributed-sites', 'cloud-init'],
          regions: [{ region: 'us-east', status: 'available' }],
          type: 'manual',
        }),
        imageFactory.build({
          capabilities: ['cloud-init'],
          regions: [],
          type: 'manual',
        }),
      ];
      return HttpResponse.json(makeResourcePage(images));
    }

    if (filter?.includes('automatic')) {
      const images = imageFactory.buildList(5, {
        capabilities: [],
        regions: [],
        type: 'automatic',
      });
      return HttpResponse.json(makeResourcePage(images));
    }

    if (filter?.includes('shared')) {
      const images = imageFactory.buildList(5, {
        capabilities: ['cloud-init'],
        image_sharing: {
          shared_by: {
            sharegroup_id: 1,
            sharegroup_label: 'test-sharegroup',
            sharegroup_uuid: '123e4567-a12b-12d3-a456-123456789101',
            source_image_id: 100,
          },
        },
        regions: [],
        type: 'shared',
      });
      return HttpResponse.json(makeResourcePage(images));
    }

    return HttpResponse.json(makeResourcePage([]));
  }),
  http.get('*/images/sharegroups/tokens', () => {
    const activeGroups = sharegroupTokenFactory.buildList(5);

    const pendingGroup = sharegroupTokenFactory.build({
      status: 'pending',
    });

    const expiredGroup = sharegroupTokenFactory.build({
      status: 'expired',
    });

    const revokedGroup = sharegroupTokenFactory.build({
      status: 'revoked',
    });

    const requestedGroup = newlyGeneratedSharegroupTokenFactory.build({
      label: 'Requested',
    });

    const joinedOrRequestedGroups = [
      ...activeGroups,
      pendingGroup,
      expiredGroup,
      requestedGroup,
      revokedGroup,
    ];

    return HttpResponse.json(makeResourcePage(joinedOrRequestedGroups));
  }),
  http.get('*/images/sharegroups/tokens/:token', () => {
    return HttpResponse.json(sharegroupTokenFactory.build());
  }),
  http.get('*/images/sharegroups/tokens/:token/sharegroup', () => {
    return HttpResponse.json(sharegroupFactory.build());
  }),
  http.post('*/images/sharegroups/tokens', () => {
    const newToken = sharegroupTokenFactory.build();

    return HttpResponse.json(newToken);
  }),
  http.post<any, UpdateImageRegionsPayload>(
    '*/v4/images/:id/regions',
    async ({ request }) => {
      const data = await request.json();

      const image = imageFactory.build();

      image.regions = data.regions.map((regionId) => ({
        region: regionId,
        status: 'pending replication',
      }));

      return HttpResponse.json(image);
    }
  ),

  http.get('*/linode/types', () => {
    return HttpResponse.json(
      makeResourcePage([
        nanodeType,
        ...standardTypes,
        ...dedicatedTypes,
        ...gpuTypesAda,
        ...gpuTypesRX,
        ...premiumTypes,
        ...acceleratedType,
        ...monthlyBillingSupportedTypes,
        ...hourlyBillingSupportedTypes,
      ])
    );
  }),
  http.get('*/linode/types-legacy', () => {
    return HttpResponse.json(makeResourcePage(linodeTypeFactory.buildList(0)));
  }),
  ...[nanodeType, ...standardTypes, ...dedicatedTypes, ...premiumTypes].map(
    (type) =>
      http.get(`*/linode/types/${type.id}`, () => {
        return HttpResponse.json(type);
      })
  ),
  http.get(`*/linode/types/*`, () => {
    return HttpResponse.json(linodeTypeFactory.build());
  }),
  http.get('*/linode/instances', async ({ request }) => {
    linodeFactory.resetSequenceNumber();
    const linodesWithFirewalls = linodeFactory.buildList(10, {
      region: 'ap-west',
    });
    const linodesWithAclpAlerts = linodeFactory.buildList(10, {
      region: 'ap-west',
      alerts: {
        system_alerts: [1, 2, 3, 4, 5],
        user_alerts: [6, 7, 8, 9, 10],
      },
    });
    const metadataLinodeWithCompatibleImage = linodeFactory.build({
      image: 'metadata-test-image',
      label: 'metadata-test-image',
    });
    const metadataLinodeWithCompatibleImageAndRegion = linodeFactory.build({
      image: 'metadata-test-image',
      label: 'metadata-test-region',
      region: 'eu-west',
    });
    const linodeInDistributedRegion = linodeFactory.build({
      image: 'distributed-region-test-image',
      label: 'Gecko Distributed Region Test',
      region: 'us-den-10',
      site_type: 'distributed',
      id: 1000,
    });
    const onlineLinodes = linodeFactory.buildList(40, {
      backups: { enabled: false },
      ipv4: ['000.000.000.000'],
      region: 'us-ord',
    });
    const linodeWithEligibleVolumes = linodeFactory.build({
      id: 20,
      label: 'debianDistro',
    });
    const offlineLinodes = linodeFactory.buildList(1, { status: 'offline' });
    const busyLinodes = linodeFactory.buildList(1, { status: 'migrating' });
    const eventLinode = linodeFactory.build({
      id: 999,
      label: 'eventful',
      status: 'rebooting',
    });
    const multipleIPLinode = linodeFactory.build({
      ipv4: [
        '192.168.0.0',
        '192.168.0.1',
        '192.168.0.2',
        '192.168.0.3',
        '192.168.0.4',
        '192.168.0.5',
      ],
      label: 'multiple-ips',
      tags: ['test1', 'test2', 'test3'],
    });
    const nonMTCPlanInMTCSupportedRegionsLinode = linodeFactory.build({
      label: 'non-mtc-plan-in-mtc-supported-regions-linode',
      region: 'us-iad',
      id: 1003,
    });
    const mtcLinodes = [
      linodeFactory.build({
        label: 'mtc-custom-plan-linode-1',
        region: 'us-iad',
        type: 'g8-premium-128-ht',
        id: 1001,
      }),
      linodeFactory.build({
        label: 'mtc-custom-plan-linode-2',
        region: 'no-osl-1',
        type: 'g8-premium-128-ht',
        id: 1002,
      }),
    ];
    const aclpSupportedRegionLinodes = [
      linodeFactory.build({
        label: 'aclp-supported-region-only-aclp-alerts-linode',
        region: 'us-iad',
        id: 1004,
      }),
      linodeFactory.build({
        label: 'aclp-supported-region-only-legacy-alerts-linode',
        region: 'us-east',
        id: 1005,
      }),
      linodeFactory.build({
        label: 'aclp-supported-region-no-alerts-linode',
        region: 'us-iad',
        id: 1006,
      }),
      linodeFactory.build({
        label: 'aclp-supported-region-both-alerts-linode',
        region: 'us-east',
        id: 1007,
      }),
    ];
    const linodeFirewall = linodeFactory.build({
      region: 'ap-west',
      label: 'Linode-firewall-test',
      id: 90909,
    });
    const linodes = [
      ...linodesWithFirewalls,
      ...linodesWithAclpAlerts,
      ...mtcLinodes,
      ...aclpSupportedRegionLinodes,
      nonMTCPlanInMTCSupportedRegionsLinode,
      metadataLinodeWithCompatibleImage,
      metadataLinodeWithCompatibleImageAndRegion,
      linodeInDistributedRegion,
      ...onlineLinodes,
      linodeWithEligibleVolumes,
      ...offlineLinodes,
      ...busyLinodes,
      linodeFactory.build({
        backups: { enabled: false },
        label: 'shadow-plan',
        type: 'g5-standard-20-s1',
      }),
      linodeFactory.build({
        backups: { enabled: false },
        label: 'shadow-plan-with-tags',
        tags: ['test1', 'test2', 'test3'],
        type: 'g5-standard-20-s1',
      }),
      linodeFactory.build({
        label: 'linode_with_tags_test1_test2',
        // eslint-disable-next-line sonarjs/no-duplicate-string
        region: 'us-central',
        tags: ['test1', 'test2'],
      }),
      linodeFactory.build({
        label: 'linode_with_tags_test2_test3',
        region: 'us-central',
        tags: ['test2', 'test3'],
      }),
      linodeFactory.build({
        label: 'linode_with_no_tags',
        region: 'us-central',
      }),
      linodeFactory.build({
        label: 'linode_with_tag_test4',
        region: 'us-east',
        tags: ['test4'],
      }),
      linodeFactory.build({
        label: 'eu-linode',
        region: 'eu-west',
      }),
      linodeFactory.build({
        backups: { enabled: false },
        label: 'DC-Specific Pricing Linode',
        region: 'id-cgk',
      }),
      eventLinode,
      multipleIPLinode,
      linodeFirewall,
    ];

    if (request.headers.get('x-filter')) {
      const headers = JSON.parse(request.headers.get('x-filter') || '{}');
      const orFilters = headers['+or'];
      const andFilters = headers['+and'];
      const regionFilter = headers.region;

      let filteredLinodes = linodes; // Default to the original linodes in case no filters are applied

      if (andFilters?.length) {
        // Check if this is a combined filter structure (multiple filter groups with +or arrays)
        const hasCombinedFilter = andFilters.some(
          (filterGroup: any) =>
            filterGroup['+or'] && Array.isArray(filterGroup['+or'])
        );

        if (hasCombinedFilter) {
          // Handle combined filter structure for CloudPulse alerts
          filteredLinodes = filteredLinodes.filter((linode) => {
            return andFilters.every((filterGroup: any) => {
              // Handle id filter group
              if (filterGroup['+or'] && Array.isArray(filterGroup['+or'])) {
                const idFilters = filterGroup['+or'].filter(
                  (f) => f.id !== undefined
                );
                const regionFilters = filterGroup['+or'].filter(
                  (f) => f.region !== undefined
                );

                // Check if linode matches any id in the id filter group
                const matchesId =
                  idFilters.length === 0 ||
                  idFilters.some((f) => Number(f.id) === linode.id);

                // Check if linode matches any region in the region filter group
                const matchesRegion =
                  regionFilters.length === 0 ||
                  regionFilters.some((f) => f.region === linode.region);

                return matchesId && matchesRegion;
              }

              return false;
            });
          });
        } else {
          // Handle legacy andFilters for other use cases
          filteredLinodes = filteredLinodes.filter((linode) => {
            const filteredById = andFilters.every(
              (filter: { id: number }) => filter.id === linode.id
            );
            const filteredByRegion = andFilters.every(
              (filter: { region: string }) => filter.region === linode.region
            );

            return filteredById || filteredByRegion;
          });
        }
      }

      // The legacy id/region filtering logic has been removed here because it
      // duplicated the work done above and incorrectly trimmed results when a
      // newer "combined" filter structure (an array of "+or" groups inside
      // "+and") was supplied. For legacy consumers the filtering is handled
      // in the `else` branch above (lines ~922–934).

      // after the linodes are filtered based on region, filter the region-filtered linodes based on selected tags if any
      if (orFilters?.length) {
        filteredLinodes = filteredLinodes.filter((linode) => {
          return orFilters.some((filter: { tags: string }) =>
            linode.tags.includes(filter.tags)
          );
        });
      }

      // filter the linodes based on supported regions
      if (orFilters?.length) {
        filteredLinodes = linodes.filter((linode) => {
          return orFilters.some(
            (filter: { region: string }) => linode.region === filter.region
          );
        });
      }

      if (regionFilter) {
        filteredLinodes = filteredLinodes.filter((linode) => {
          return linode.region === regionFilter;
        });
      }

      return HttpResponse.json(makeResourcePage(filteredLinodes));
    }
    return HttpResponse.json(makeResourcePage(linodes));
  }),

  http.get('*/linode/instances/:id', async ({ params }) => {
    const mockLinodeDetailById = (id: number) => {
      const linodeMTCPlanDetails = [
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'mtc-custom-plan-linode-1',
          region: 'us-iad',
          type: 'g8-premium-128-ht',
        }),
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'mtc-custom-plan-linode-2',
          region: 'no-osl-1',
          type: 'g8-premium-128-ht',
        }),
      ];
      const linodeAclpSupportedRegionDetails = [
        // 1. Example: Linode with ACLP alerts in an ACLP-supported region (mock Linode ID: 1004)
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'aclp-supported-region-only-aclp-alerts-linode',
          region: 'us-iad',
          alerts: {
            user_alerts: [21, 22, 23, 24, 25],
            system_alerts: [19, 20],
            cpu: 0,
            io: 0,
            network_in: 0,
            network_out: 0,
            transfer_quota: 0,
          },
        }),
        // 2. Example: Linode with only Legacy Alerts in an ACLP-supported region (mock Linode ID: 1005)
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'aclp-supported-region-only-legacy-alerts-linode',
          region: 'us-east',
          alerts: {
            user_alerts: [],
            system_alerts: [],
            cpu: 10,
            io: 10000,
            network_in: 0,
            network_out: 0,
            transfer_quota: 80,
          },
        }),
        // 3. Example: Linode in an ACLP-supported region with NO enabled alerts (mock Linode ID: 1006)
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'aclp-supported-region-no-alerts-linode',
          region: 'us-iad',
          alerts: {
            user_alerts: [],
            system_alerts: [],
            cpu: 0,
            io: 0,
            network_in: 0,
            network_out: 0,
            transfer_quota: 0,
          },
        }),
        // 4. Example: Linode with both ACLP and Legacy Alerts in an ACLP-supported region (mock Linode ID: 1007)
        linodeFactory.build({
          id,
          backups: { enabled: false },
          label: 'aclp-supported-region-both-alerts-linode',
          region: 'us-east',
          alerts: {
            user_alerts: [21, 22, 23, 24, 25],
            system_alerts: [19, 20],
            cpu: 90,
            io: 90000,
            network_in: 0,
            network_out: 0,
            transfer_quota: 90,
          },
        }),
      ];
      const linodeNonMTCPlanInMTCSupportedRegionsDetail = linodeFactory.build({
        id,
        backups: { enabled: false },
        label: 'non-mtc-plan-in-mtc-supported-regions-linode',
        region: 'us-iad',
      });
      const linodeInDistributedRegionDetail = linodeFactory.build({
        id,
        backups: { enabled: false },
        label: 'Gecko Distributed Region Test',
        region: 'us-den-10',
      });
      const linodeDetail = linodeFactory.build({
        id,
        backups: { enabled: false },
        label: 'linode-detail',
        region: 'us-ord',
      });

      switch (id) {
        case 1000:
          return linodeInDistributedRegionDetail;
        case 1001:
          return linodeMTCPlanDetails[0];
        case 1002:
          return linodeMTCPlanDetails[1];
        case 1003:
          return linodeNonMTCPlanInMTCSupportedRegionsDetail;
        case 1004:
          return linodeAclpSupportedRegionDetails[0];
        case 1005:
          return linodeAclpSupportedRegionDetails[1];
        case 1006:
          return linodeAclpSupportedRegionDetails[2];
        case 1007:
          return linodeAclpSupportedRegionDetails[3];
        default:
          return linodeDetail;
      }
    };
    const id = Number(params.id);
    const response = mockLinodeDetailById(id);
    return HttpResponse.json(response);
  }),
  http.get('*/linode/instances/:id/firewalls', async () => {
    const firewalls = firewallFactory.buildList(1);
    firewallFactory.resetSequenceNumber();
    return HttpResponse.json(makeResourcePage(firewalls));
  }),
  http.get('*/linode/kernels', async () => {
    const kernels = LinodeKernelFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(kernels));
  }),
  http.delete('*/instances/*', async () => {
    return HttpResponse.json({});
  }),
  http.get('*/instances/*/configs', async () => {
    const configs = linodeConfigFactory.buildList(3);
    return HttpResponse.json(makeResourcePage(configs));
  }),
  http.get('*/instances/*/disks', async () => {
    const disks = linodeDiskFactory.buildList(3);
    return HttpResponse.json(makeResourcePage(disks));
  }),
  http.put('*/instances/*/disks/:id', async ({ params }) => {
    const id = Number(params.id);
    const disk = linodeDiskFactory.build({ id });
    // If you want to mock an error
    // return HttpResponse.json({ errors: [{ field: 'label', reason: 'OMG!' }] }));
    return HttpResponse.json(disk);
  }),
  http.get('*/instances/*/transfer', async () => {
    const transfer = linodeTransferFactory.build();
    return HttpResponse.json(transfer);
  }),
  http.get('*/instances/*/stats*', async () => {
    const stats = linodeStatsFactory.build();
    return HttpResponse.json(stats);
  }),
  http.get('*/instances/*/stats', async () => {
    const stats = linodeStatsFactory.build();
    return HttpResponse.json(stats);
  }),
  http.get('*/instances/*/ips', async () => {
    const ips = linodeIPFactory.build();
    return HttpResponse.json(ips);
  }),
  http.post('*/linode/instances', async ({ request }) => {
    const body = await request.json();
    const payload = body as any;
    const linode = linodeFactory.build({
      image: payload?.image ?? 'linode/debian-10',
      label: payload?.label ?? 'new-linode',
      region: payload?.region ?? 'us-east',
      type: payload?.type ?? 'g6-standard-1',
    });
    return HttpResponse.json(linode);
    // return HttpResponse.json({ errors: [{ reason: 'Invalid label', field: 'data.label' }] }));
  }),

  http.get('*/lke/clusters', async () => {
    const clusters = kubernetesAPIResponse.buildList(10);
    const enterpriseClusters = kubernetesAPIResponse.buildList(11, {
      tier: 'enterprise',
      region: 'ap-west',
    });
    return HttpResponse.json(
      makeResourcePage([...clusters, ...enterpriseClusters])
    );
  }),
  http.get('*/lke/types', async () => {
    const lkeTypes = [
      lkeStandardAvailabilityTypeFactory.build(),
      lkeHighAvailabilityTypeFactory.build(),
      lkeEnterpriseTypeFactory.build(),
    ];
    return HttpResponse.json(makeResourcePage(lkeTypes));
  }),
  http.get('*/lke/versions', async () => {
    const versions = kubernetesVersionFactory.buildList(1);
    return HttpResponse.json(makeResourcePage(versions));
  }),
  http.get('*/lke/clusters/:clusterId', async ({ params }) => {
    const id = Number(params.clusterId);
    const cluster = kubernetesAPIResponse.build({ id, k8s_version: '1.16' });
    return HttpResponse.json(cluster);
    // return HttpResponse.json({}, { status: 404 });
  }),
  http.put('*/lke/clusters/:clusterId', async ({ params }) => {
    const id = Number(params.clusterId);
    const k8s_version = params.k8s_version as string;
    const cluster = kubernetesAPIResponse.build({
      id,
      k8s_version,
    });
    return HttpResponse.json(cluster);
  }),
  http.get('*/lke/clusters/:clusterId/pools', async () => {
    const encryptedPools = nodePoolFactory.buildList(5);
    const unencryptedPools = nodePoolFactory.buildList(5, {
      disk_encryption: 'disabled',
    });
    const paginatedPool = nodePoolFactory.build({
      nodes: kubeLinodeFactory.buildList(26),
    });
    return HttpResponse.json(
      makeResourcePage([...encryptedPools, ...unencryptedPools, paginatedPool])
    );
  }),
  http.get('*/lke/clusters/*/api-endpoints', async () => {
    const endpoints = kubeEndpointFactory.buildList(2);
    return HttpResponse.json(makeResourcePage(endpoints));
  }),
  http.get('*/lke/clusters/*/recycle', async () => {
    return HttpResponse.json({});
  }),
  http.get('*/v4beta/networking/firewalls', () => {
    const firewalls = [
      ...firewallFactory.buildList(9),
      firewallFactory.build({
        entities: [
          firewallEntityfactory.build({
            type: 'nodebalancer',
            parent_entity: null,
            id: 333,
            label: 'NodeBalancer-33',
          }),
        ],
      }),
      firewallFactory.build({
        entities: [
          firewallEntityfactory.build({
            type: 'linode_interface',
            parent_entity: firewallEntityfactory.build({
              type: 'linode',
              id: 123,
              label: 'Linode-123',
            }),
          }),
          firewallEntityfactory.build({
            type: 'linode',
            label: 'Linode-firewall-test',
            parent_entity: null,
            id: 90909,
          }),
        ],
      }),
      firewallFactory.build({
        label: 'Firewall - Nodebalancer',
        id: 25,
        entities: [
          firewallEntityfactory.build({
            type: 'nodebalancer',
            label: 'Nodebalancer-test',
            parent_entity: null,
            id: 333,
          }),
        ],
      }),
      // Firewall with the Rule and RuleSet Reference
      firewallFactory.build({
        id: 1001,
        label: 'firewall with rule and ruleset reference',
        rules: firewallRulesFactory.build({
          inbound: [
            { ruleset: 123 }, // Referenced Ruleset to the Firewall (ID 123)
            { ruleset: 123456789 }, // Referenced Ruleset to the Firewall (ID 123456789)
            ...firewallRuleFactory.buildList(1),
          ],
        }),
      }),
    ];
    firewallFactory.resetSequenceNumber();
    return HttpResponse.json(makeResourcePage(firewalls));
  }),
  http.get('*/v4beta/networking/firewalls/*/devices', () => {
    const devices = firewallDeviceFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(devices));
  }),
  http.get('*/v4beta/networking/firewalls/rulesets', () => {
    const rulesetWithPrefixLists = firewallRuleSetFactory.build({
      rules: firewallRuleFactory.buildList(1, {
        addresses: {
          ipv4: [
            'pl:system:resolvers:test',
            'pl:system:test',
            '192.168.1.200',
            '192.168.1.201',
          ],
          ipv6: [
            '2001:db8:85a3::8a2e:371:7335/128',
            'pl:system:test',
            'pl::vpcs:test',
          ],
        },
      }),
    });
    const rulesets = [
      rulesetWithPrefixLists,
      ...firewallRuleSetFactory.buildList(9),
    ];
    return HttpResponse.json(makeResourcePage(rulesets));
  }),
  http.get('*/v4beta/networking/prefixlists', ({ request }) => {
    const prefixlists = [
      ...firewallPrefixListFactory.buildList(10),
      ...Array.from({ length: 2 }, (_, i) =>
        firewallPrefixListFactory.build({
          name: `pl::vpcs:supports-both-${i + 1}`,
          description: `pl::vpcs:supports-both-${i + 1} description`,
        })
      ),
      // Prefix List variants / cases
      ...[
        { name: 'pl::supports-both' },
        { name: 'pl:system:supports-only-ipv4', ipv6: null },
        { name: 'pl::supports-only-ipv6', ipv4: null },
        { name: 'pl::supports-both-but-ipv6-empty', ipv6: [] },
        { name: 'pl::supports-both-but-empty-both', ipv4: [], ipv6: [] },
        { name: 'pl::marked-for-deletion', deleted: '2025-11-18T18:51:11' },
        { name: 'pl::not-supported', ipv4: null, ipv6: null },
      ].map((variant) =>
        firewallPrefixListFactory.build({
          ...variant,
          description: `${variant.name} description`,
        })
      ),
    ];

    if (request.headers.get('x-filter')) {
      const filter = JSON.parse(request.headers.get('x-filter') || '{}');

      if (filter['name']) {
        const existingPrefixList = prefixlists.find(
          (pl) => pl.name === filter.name
        );

        // SPECIAL_PREFIX_LIST_NAMES may expand in the future if returned by the API
        const isPrefixListSpecial = SPECIAL_PREFIX_LIST_NAMES.includes(
          filter.name
        );

        const match = isPrefixListSpecial
          ? [] // Special PLs: API currently returns empty; @TODO: update with actual response once API supports them
          : [
              existingPrefixList ??
                firewallPrefixListFactory.build({
                  name: filter.name,
                  description: `${filter.name} description`,
                }),
            ];
        return HttpResponse.json(makeResourcePage(match));
      }
    }
    return HttpResponse.json(makeResourcePage(prefixlists));
  }),
  http.get(
    '*/v4beta/networking/firewalls/rulesets/:rulesetId',
    ({ params }) => {
      const getRuleSetDetailById = (rulesetId: number) => {
        switch (rulesetId) {
          case 123:
            // Ruleset with 123 Id
            return firewallRuleSetFactory.build({
              id: 123,
            });
          case 123456789:
            // Ruleset with larger ID 123456789, Longer label with 32 chars, PrefixLists, and
            // Marked for deletion status
            return firewallRuleSetFactory.build({
              id: 123456789,
              label: 'ruleset-with-a-longer-32ch-label',
              deleted: '2025-11-18T18:51:11',
              description:
                'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Donec a fermentum quam. Mauris posuere dapibus aliquet. Ut id dictum magna, vitae congue turpis. Curabitur sollicitudin odio vel lacus vehicula maximus.',
              rules: firewallRuleFactory.buildList(1, {
                addresses: {
                  ipv4: [
                    'pl:system:resolvers:test',
                    'pl:system:test',
                    'pl::vpcs:<current>', // special prefixlist
                    '192.168.1.200',
                    '192.168.1.201',
                  ],
                  ipv6: [
                    '2001:db8:85a3::8a2e:371:7335/128',
                    'pl:system:test',
                    'pl::vpcs:test',
                  ],
                },
              }),
            });
          default:
            return firewallRuleSetFactory.build();
        }
      };
      const firewallRuleSet = getRuleSetDetailById(Number(params.rulesetId));
      return HttpResponse.json(firewallRuleSet);
    }
  ),
  http.get('*/v4beta/networking/firewalls/:firewallId', ({ params }) => {
    const firewall =
      params.firewallId === '1001'
        ? firewallFactory.build({
            id: 1001,
            label: 'firewall with rule and ruleset reference',
            rules: firewallRulesFactory.build({
              inbound: [
                { ruleset: 123 }, // Referenced Ruleset to the Firewall (ID 123)
                { ruleset: 123456789 }, // Referenced Ruleset to the Firewall (ID 123456789)
                ...firewallRuleFactory.buildList(1, {
                  addresses: {
                    ipv4: [
                      'pl::supports-both',
                      'pl:system:supports-only-ipv4',
                      '192.168.1.213',
                      '192.168.1.214',
                      'pl::vpcs:supports-both-1',
                      'pl::supports-both-but-empty-both',
                      '172.31.255.255',
                      'pl::marked-for-deletion',
                      'pl::vpcs:<current>', // special prefixlist
                    ],
                    ipv6: [
                      'pl::supports-both',
                      'pl::supports-only-ipv6',
                      'pl::supports-both-but-ipv6-empty',
                      'pl::vpcs:supports-both-2',
                      '2001:db8:85a3::8a2e:370:7334/128',
                      '2001:db8:85a3::8a2e:371:7335/128',
                      // Duplicate PrefixList entries like the below one, may not appear, but if they do,
                      // our logic will treat them as a single entity within the ipv4 or ipv6 array.
                      'pl::vpcs:supports-both-2',
                      '2001:db8:85a3::8a2e:372:7336/128',
                      'pl::subnets:<current>', // special prefixlist
                    ],
                  },
                  ports: '22, 53, 80, 100, 443, 3306',
                  protocol: 'UDP',
                  action: 'ACCEPT',
                }),
              ],
            }),
          })
        : firewallFactory.build();
    return HttpResponse.json(firewall);
  }),
  http.put<{}, { status: FirewallStatus }>(
    '*/v4beta/networking/firewalls/:firewallId',
    async ({ request }) => {
      const body = await request.json();
      const firewall = firewallFactory.build({
        status: body?.['status'] ?? 'disabled',
      });
      return HttpResponse.json(firewall);
    }
  ),
  // http.post('*/account/agreements', () => {
  //   return res(ctx.status(500), ctx.json({ reason: 'Unknown error' }));
  // }),
  http.post('*/v4beta/networking/firewalls', async ({ request }) => {
    const body = await request.json();
    const payload = body as any;
    const newFirewall = firewallFactory.build({
      label: payload.label ?? 'mock-firewall',
    });
    return HttpResponse.json(newFirewall);
  }),
  http.get('*/v4/nodebalancers', () => {
    const nodeBalancers = [
      ...nodeBalancerFactory.buildList(3),
      nodeBalancerFactory.build({
        id: 333,
        label: 'NodeBalancer-33',
        region: 'ap-west',
      }),
      nodeBalancerFactory.build({
        id: 334,
        label: 'nodebalancer-with-no-configs',
      }),
      nodeBalancerFactory.build({
        id: 335,
        label: 'premium-nodebalancer-with-no-configs',
        type: 'premium',
      }),
    ];

    return HttpResponse.json(makeResourcePage(nodeBalancers));
  }),
  http.get('*/v4/nodebalancers/types', () => {
    const nodeBalancerTypes = nodeBalancerTypeFactory.buildList(1);
    return HttpResponse.json(makeResourcePage(nodeBalancerTypes));
  }),
  http.get('*/v4/nodebalancers/:nodeBalancerID', ({ params }) => {
    const nodeBalancer = nodeBalancerFactory.build({
      id: Number(params.nodeBalancerID),
    });
    return HttpResponse.json(nodeBalancer);
  }),
  http.get('*/v4beta/nodebalancers/:nodeBalancerID', ({ params }) => {
    const nodeBalancer = nodeBalancerFactory.build({
      id: Number(params.nodeBalancerID),
      lke_cluster: {
        id: 1,
        label: 'lke-e-123',
        type: 'lkecluster',
        url: 'v4/lke/clusters/1',
      },
      type: 'premium',
    });
    return HttpResponse.json(nodeBalancer);
  }),
  http.get('*/nodebalancers/:nodeBalancerID/configs', ({ params }) => {
    // Mocked IDs of NodeBalancers that have no configs
    const isNodeBalancerWithNoConfigs = [334, 335].includes(
      Number(params.nodeBalancerID)
    );

    const configs = isNodeBalancerWithNoConfigs
      ? []
      : nodeBalancerConfigFactory.buildList(2, {
          nodebalancer_id: Number(params.nodeBalancerID),
        });
    return HttpResponse.json(makeResourcePage(configs));
  }),
  http.get('*/nodebalancers/:nodeBalancerID/configs/:configID/nodes', () => {
    const configs = [
      nodeBalancerConfigNodeFactory.build({ status: 'UP' }),
      nodeBalancerConfigNodeFactory.build({ status: 'DOWN' }),
      nodeBalancerConfigNodeFactory.build({ status: 'unknown' }),
    ];
    return HttpResponse.json(makeResourcePage(configs));
  }),
  http.get('*/v4/object-storage/types', () => {
    const objectStorageTypes = [
      objectStorageTypeFactory.build(),
      objectStorageOverageTypeFactory.build(),
    ];
    return HttpResponse.json(makeResourcePage(objectStorageTypes));
  }),
  ...getObjectStorageRegions(),
  ...getObjectStorageEndpoints(),
  http.get('*/v4*/object-storage/quotas', () => {
    const quotas = [
      objEndpointQuotaFactory.build({
        description: 'The total capacity of your Object Storage account',
        endpoint_type: 'E0',
        quota_limit: 1_000_000_000_000_000,
        quota_name: 'Total Capacity',
        resource_metric: 'byte',
      }),
    ];

    return HttpResponse.json(makeResourcePage(quotas));
  }),
  http.get('*/v4*/volumes/quotas', () => {
    const quotas: VolumesQuota[] = [
      {
        quota_id: 'vol-capacity-us-east',
        description: 'Maximum storage capacity in us-east region',
        quota_limit: 51200,
        quota_name: 'Block Storage Capacity',
        quota_type: 'vol-capacity',
        resource_metric: 'gigabyte',
        scope: 'region',
        region: 'us-east',
        has_usage: true,
      },
      {
        quota_id: 'vol-volumes-us-east',
        quota_type: 'vol-volumes',
        quota_name: 'Block Storage Volume Count',
        description: 'Maximum number of volumes in us-east region',
        quota_limit: 50,
        resource_metric: 'volume',
        scope: 'region',
        region: 'us-east',
        has_usage: true,
      },
      {
        quota_id: 'vol-attachments-us-east',
        quota_type: 'vol-attachments',
        quota_name: 'Block Storage Attachment Count',
        description:
          'Maximum number of concurrent volume attachments in us-east region',
        quota_limit: 400,
        resource_metric: 'attachment',
        scope: 'region',
        region: 'us-east',
        has_usage: true,
      },
    ];

    return HttpResponse.json(makeResourcePage(quotas));
  }),
  http.get('*object-storage/buckets/*/*/access', async () => {
    await sleep(2000);
    return HttpResponse.json(objectStorageBucketAccessFactory.build());
  }),

  http.put('*object-storage/buckets/*/*/access', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
  http.get('*object-storage/buckets/*/*/ssl', async () => {
    await sleep(2000);
    return HttpResponse.json({ ssl: false });
  }),
  http.post('*object-storage/buckets/*/*/ssl', async () => {
    await sleep(2000);
    return HttpResponse.json({ ssl: true });
  }),
  http.delete('*object-storage/buckets/*/*/ssl', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
  http.delete('*object-storage/buckets/*/*', async () => {
    await sleep(2000);
    return HttpResponse.json({});
  }),
  http.get('*/object-storage/buckets/*/*/object-list', ({ request }) => {
    const url = new URL(request.url);
    const pageSize = Number(url.searchParams.get('page_size') || 100);
    const marker = url.searchParams.get('marker');

    if (!marker) {
      const end =
        pageSize > staticObjects.length ? staticObjects.length : pageSize;
      const is_truncated = staticObjects.length > pageSize;

      const page = staticObjects.slice(0, end);
      return HttpResponse.json(
        makeObjectsPage(page, {
          is_truncated,
          next_marker: is_truncated ? staticObjects[pageSize].name : null,
        })
      );
    }
    const index = staticObjects.findIndex((object) => object.name == marker);

    const end =
      index + pageSize > staticObjects.length
        ? staticObjects.length
        : index + pageSize;

    const page = staticObjects.slice(index, end);

    const is_truncated =
      page[page.length - 1].name !=
      staticObjects[staticObjects.length - 1].name;

    return HttpResponse.json(
      makeObjectsPage(page, {
        is_truncated,
        next_marker: is_truncated ? staticObjects[end].name : null,
      })
    );
  }),
  http.get('*/object-storage/buckets/:region', ({ params, request }) => {
    const url = new URL(request.url);

    const region = params.region as string;

    objectStorageBucketFactoryGen2.resetSequenceNumber();
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 25);

    const randomBucketNumber = getRandomWholeNumber(1, 500);
    const randomEndpointType = `E${Math.floor(
      Math.random() * 4
    )}` as ObjectStorageEndpointTypes;

    const buckets =
      region !== 'ap-west' && region !== 'us-iad'
        ? objectStorageBucketFactoryGen2.buildList(1, {
            cluster: `${region}-1`,
            endpoint_type: randomEndpointType,
            hostname: `obj-bucket-${randomBucketNumber}.${region}.linodeobjects.com`,
            label: `obj-bucket-${randomBucketNumber}`,
            region,
          })
        : [];
    if (region === 'ap-west') {
      buckets.push(
        objectStorageBucketFactoryGen2.build({
          cluster: `ap-west-1`,
          endpoint_type: 'E3',
          s3_endpoint: 'ap-west-1.linodeobjects.com',
          hostname: `obj-bucket-804.ap-west.linodeobjects.com`,
          label: `obj-bucket-804`,
          region,
        })
      );
      buckets.push(
        objectStorageBucketFactoryGen2.build({
          cluster: `ap-west-1`,
          endpoint_type: 'E3',
          s3_endpoint: 'ap-west-1.linodeobjects.com',
          hostname: `obj-bucket-902.ap-west.linodeobjects.com`,
          label: `obj-bucket-902`,
          region,
        })
      );
    }
    if (region === 'us-iad')
      buckets.push(
        objectStorageBucketFactoryGen2.build({
          cluster: `us-iad-1`,
          endpoint_type: 'E3',
          s3_endpoint: 'us-iad-1.linodeobjects.com',
          hostname: `obj-bucket-230.us-iad.linodeobjects.com`,
          label: `obj-bucket-230`,
          region,
        })
      );
    return HttpResponse.json({
      data: buckets.slice(
        (page - 1) * pageSize,
        (page - 1) * pageSize + pageSize
      ),
      page,
      pages: Math.ceil(buckets.length / pageSize),
      results: buckets.length,
    });
  }),
  http.get('*/object-storage/buckets', () => {
    const buckets = objectStorageBucketFactoryGen2.buildList(10);
    return HttpResponse.json(makeResourcePage(buckets));
  }),
  http.post('*/object-storage/buckets', () => {
    return HttpResponse.json(objectStorageBucketFactoryGen2.build());
  }),

  http.get('*object-storage/keys', () => {
    return HttpResponse.json(
      makeResourcePage([
        ...objectStorageKeyFactory.buildList(1),
        ...objectStorageKeyFactory.buildList(1, {
          regions: [
            { id: 'us-east', s3_endpoint: 'us-east.com' },
            { id: 'nl-ams', s3_endpoint: 'nl-ams.com' },
            { id: 'us-southeast', s3_endpoint: 'us-southeast.com' },
            { id: 'in-maa', s3_endpoint: 'in-maa.com' },
            { id: 'us-lax', s3_endpoint: 'us-lax.com' },
            { id: 'us-mia', s3_endpoint: 'us-mia.com' },
            { id: 'it-mil', s3_endpoint: 'it-mil.com' },
          ],
        }),
        ...objectStorageKeyFactory.buildList(1, {
          regions: [
            { id: 'us-east', s3_endpoint: 'us-east.com' },
            { id: 'nl-ams', s3_endpoint: 'nl-ams.com' },
            { id: 'us-southeast', s3_endpoint: 'us-southeast.com' },
            { id: 'in-maa', s3_endpoint: 'in-maa.com' },
            { id: 'us-lax', s3_endpoint: 'us-lax.com' },
          ],
        }),
        ...objectStorageKeyFactory.buildList(1, {
          bucket_access: [
            {
              bucket_name: 'test007',
              cluster: 'us-east-1',
              permissions: 'read_only',
              region: 'us-east',
            },
            {
              bucket_name: 'test001',
              cluster: 'nl-ams-1',
              permissions: 'read_write',
              region: 'nl-ams',
            },
          ],
          limited: true,
          regions: [
            { id: 'us-east', s3_endpoint: 'us-east.com' },
            { id: 'nl-ams', s3_endpoint: 'nl-ams.com' },
          ],
        }),
      ])
    );
  }),
  http.post<any, CreateObjectStorageKeyPayload>(
    '*object-storage/keys',
    async ({ request }) => {
      const body = await request.json();
      const { label, regions } = body;

      const regionsData = regions?.map((region: string) => ({
        id: region,
        s3_endpoint: `${region}.com`,
      }));

      return HttpResponse.json(
        objectStorageKeyFactory.build({
          label,
          regions: regionsData,
        })
      );
    }
  ),
  http.put<any, CreateObjectStorageKeyPayload>(
    '*object-storage/keys/:id',
    async ({ request }) => {
      const body = await request.json();
      const { label, regions } = body;

      const regionsData = regions?.map((region: string) => ({
        id: region,
        s3_endpoint: `${region}.com`,
      }));

      return HttpResponse.json(
        objectStorageKeyFactory.build({
          label,
          regions: regionsData,
        })
      );
    }
  ),
  http.delete('*object-storage/keys/:id', () => {
    return HttpResponse.json({});
  }),
  http.get('*/v4/domains', () => {
    const domains = domainFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(domains));
  }),
  http.get('*/v4/domains/:id', () => {
    const domain = domainFactory.build();
    return HttpResponse.json(domain);
  }),
  http.get('*/v4/domains/*/records', () => {
    const records = domainRecordFactory.buildList(1);
    return HttpResponse.json(makeResourcePage(records));
  }),
  http.post('*/domains/*/records', () => {
    const record = domainRecordFactory.build();
    return HttpResponse.json(record);
  }),
  http.post('*/volumes/migrate', () => {
    return HttpResponse.json({});
  }),
  http.get('*/regions/*/migration-queue', () => {
    return HttpResponse.json({
      linodes: 8,
      volumes: 953,
    });
  }),
  http.get('*/volumes', () => {
    const statuses: VolumeStatus[] = [
      'active',
      'creating',
      'migrating',
      'key_rotating',
      'offline',
      'resizing',
    ];
    const volumes = statuses.map((status) =>
      volumeFactory.build({
        status,
        id: 1,
        region: 'ap-west',
        linode_id: 1,
        linode_label: 'linode-1',
      })
    );
    volumes.push(
      ...volumeFactory.buildList(1, { region: 'us-east', linode_id: 2 })
    );
    volumes.push(
      ...volumeFactory.buildList(1, { region: 'us-east', linode_id: 3 })
    );
    volumes.push(
      ...volumeFactory.buildList(1, { region: 'us-east', linode_id: 4 })
    );
    volumes.push(
      ...volumeFactory.buildList(1, { region: 'us-east', linode_id: 5 })
    );
    volumes.push(
      ...volumeFactory.buildList(1, { region: 'eu-central', linode_id: 6 })
    );
    volumes.push(
      ...volumeFactory.buildList(1, {
        id: 7,
        label: 'volume-7',
        region: 'ap-west',
        linode_id: 7,
        linode_label: 'linode-7',
      })
    );
    return HttpResponse.json(makeResourcePage(volumes));
  }),
  http.get('*/v4/volumes/:id', () => {
    const volume = volumeFactory.build();
    return HttpResponse.json(volume);
  }),
  http.get('*/volumes/types', () => {
    const volumeTypes = volumeTypeFactory.buildList(1);
    return HttpResponse.json(makeResourcePage(volumeTypes));
  }),
  http.post('*/volumes', () => {
    const volume = volumeFactory.build();
    return HttpResponse.json(volume);
  }),
  http.get('*/vlans', () => {
    const vlans = VLANFactory.buildList(30);
    return HttpResponse.json(makeResourcePage(vlans));
  }),
  http.get('*/profile/preferences', () => {
    return HttpResponse.json({
      theme: getStorage(MOCK_THEME_STORAGE_KEY) ?? 'system',
      aclpPreference: {
        dashboardId: 12,
        dateTimeDuration: {
          preset: 'Last 12 hours',
          start: '2026-09-17T17:39:00.915+00:00',
          end: '2026-09-18T05:39:00.915+00:00',
          timeZone: 'Etc/GMT',
        },
        widgetGroup: {
          name: 'Usage & Traffic',
          toggle: 'model_id',
        },
        widgets: {
          Tokens: {
            label: 'Tokens',
            timeGranularity: {
              unit: 'min',
              value: 5,
            },
            aggregateFunction: 'avg',
          },
          'Request Volume': {
            label: 'Request Volume',
            timeGranularity: {
              unit: 'min',
              value: 1,
            },
          },
        },
      },
    });
  }),
  http.get('*/profile/devices', () => {
    return HttpResponse.json(
      makeResourcePage(trustedDeviceFactory.buildList(30))
    );
  }),
  http.put('*/profile/preferences', async ({ request }) => {
    const reqBody = await request.json();
    const body = reqBody as any;
    return HttpResponse.json({ ...body });
  }),
  http.get('*/kubeconfig', () => {
    return HttpResponse.json({ kubeconfig: 'SSBhbSBhIHRlYXBvdA==' });
  }),
  http.get('*invoices/555/items', () => {
    return HttpResponse.json(
      makeResourcePage([
        invoiceItemFactory.build({
          label: 'Linode',
          region: 'br-gru',
        }),
        invoiceItemFactory.build({
          label: 'Outbound Transfer Overage',
          region: null,
        }),
        invoiceItemFactory.build({
          label: 'Outbound Transfer Overage',
          region: 'id-cgk',
        }),
      ])
    );
  }),

  http.get('*invoices/:invoiceId/items', () => {
    const items = invoiceItemFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(items, { page: 1, pages: 4 }));
  }),
  http.get('*/account', () => {
    const account = accountFactory.build({
      active_promotions: promoFactory.buildList(1),
      active_since: '2022-11-30',
      balance: 50,
      company: 'Mock Company',
      billing_source: 'linode',
    });
    return HttpResponse.json(account);
  }),
  http.get('*/account/availability', () => {
    const newarkStorage = accountAvailabilityFactory.build({
      region: 'us-east-0',
      unavailable: ['Object Storage'],
    });
    const atlanta = accountAvailabilityFactory.build({
      region: 'us-southeast',
      unavailable: ['Block Storage', 'Managed Databases'],
    });
    const singapore = accountAvailabilityFactory.build({
      region: 'ap-south',
      unavailable: ['Linodes', 'Kubernetes', 'NodeBalancers'],
    });
    const tokyo = accountAvailabilityFactory.build({
      region: 'ap-northeast',
      unavailable: ['Linodes', 'Block Storage', 'Kubernetes', 'NodeBalancers'],
    });
    return HttpResponse.json(
      makeResourcePage([atlanta, newarkStorage, singapore, tokyo])
    );
  }),
  http.get('*/account/availability/:regionId', () => {
    return HttpResponse.json(accountAvailabilityFactory.build());
  }),
  http.put('*/account', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ ...accountFactory.build(), ...(body as any) });
  }),
  http.get('*/account/transfer', () => {
    const transfer = accountTransferFactory.build();
    return HttpResponse.json(transfer);
  }),
  http.get('*/account/payments', () => {
    const paymentWithLargeId = paymentFactory.build({
      id: 123_456_789_123_456,
    });
    const payments = paymentFactory.buildList(5);
    return HttpResponse.json(
      makeResourcePage([paymentWithLargeId, ...payments])
    );
  }),
  http.get('*/account/invoices', () => {
    const linodeInvoice = invoiceFactory.build({
      date: '2022-12-01T18:04:01',
      label: 'LinodeInvoice',
    });
    const akamaiInvoice = invoiceFactory.build({
      date: '2022-12-16T18:04:01',
      label: 'AkamaiInvoice',
    });
    const invoiceWithLargerId = invoiceFactory.build({
      id: 123_456_789_123_456,
      label: 'Invoice with Large ID',
    });
    return HttpResponse.json(
      makeResourcePage([linodeInvoice, akamaiInvoice, invoiceWithLargerId])
    );
  }),
  http.get('*/account/invoices/:invoiceId', () => {
    const linodeInvoice = invoiceFactory.build({
      date: '2022-12-01T18:04:01',
      id: 1234,
      label: 'LinodeInvoice',
    });
    return HttpResponse.json(linodeInvoice);
  }),
  http.get('*/account/maintenance', ({ request }) => {
    const url = new URL(request.url);

    accountMaintenanceFactory.resetSequenceNumber();
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 25);
    const headers = JSON.parse(request.headers.get('x-filter') || '{}');

    const accountMaintenance =
      headers.status === 'completed'
        ? accountMaintenanceFactory.buildList(30, { status: 'completed' })
        : [
            ...accountMaintenanceFactory.buildList(90, { status: 'pending' }),
            ...accountMaintenanceFactory.buildList(3, { status: 'started' }),
          ];

    if (request.headers.get('x-filter')) {
      accountMaintenance.sort((a, b) => {
        const statusA = a[headers['+order_by'] as keyof AccountMaintenance];
        const statusB = b[headers['+order_by'] as keyof AccountMaintenance];

        if (statusA === null || statusB === null) {
          return 0;
        }

        if (statusA < statusB) {
          return -1;
        }
        if (statusA > statusB) {
          return 1;
        }
        return 0;
      });

      if (headers['+order'] == 'desc') {
        accountMaintenance.reverse();
      }
      return HttpResponse.json({
        data: accountMaintenance.slice(
          (page - 1) * pageSize,
          (page - 1) * pageSize + pageSize
        ),
        page,
        pages: Math.ceil(accountMaintenance.length / pageSize),
        results: accountMaintenance.length,
      });
    }

    return HttpResponse.json(makeResourcePage(accountMaintenance));
  }),

  http.get('*/account/child-accounts', ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 25);
    const childAccounts = accountFactory.buildList(100);
    return HttpResponse.json({
      data: childAccounts.slice(
        (page - 1) * pageSize,
        (page - 1) * pageSize + pageSize
      ),
      page,
      pages: Math.ceil(childAccounts.length / pageSize),
      results: childAccounts.length,
    });
  }),
  http.get('*/account/child-accounts/:euuid', () => {
    const childAccount = accountFactory.buildList(1);
    return HttpResponse.json(childAccount);
  }),
  http.post('*/account/child-accounts/:euuid/token', () => {
    // Delegate tokens expire in 15 minutes.
    const now = new Date();
    const expiry = new Date(now.setMinutes(now.getMinutes() + 15));

    const proxyToken = appTokenFactory.build({
      expiry: expiry.toISOString(),
      token: `Bearer ${import.meta.env.COMPUTE_PROXY_PAT}`,
    });
    return HttpResponse.json(proxyToken);
  }),
  http.get('*/account/users', ({ request }) => {
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') || 1);
    const pageSize = Number(url.searchParams.get('page_size') || 25);
    const headers = JSON.parse(request.headers.get('x-filter') || '{}');

    const accountUsers = [
      accountUserFactory.build({
        last_login: { login_datetime: '2023-10-16T17:04', status: 'failed' },
        tfa_enabled: true,
      }),
      accountUserFactory.build({
        last_login: {
          login_datetime: '2023-10-06T12:04',
          status: 'successful',
        },
      }),
      accountUserFactory.build({ last_login: null }),
      childAccountUser,
      parentAccountUser,
      proxyAccountUser,
      parentAccountNonAdminUser,
    ];

    if (request.headers.get('x-filter')) {
      let filteredAccountUsers = accountUsers;

      if (headers['user_type']) {
        if (headers['user_type']['+neq']) {
          filteredAccountUsers = accountUsers.filter(
            (user) => user.user_type !== headers['user_type']['+neq']
          );
        } else {
          filteredAccountUsers = accountUsers.filter(
            (user) => user.user_type === headers['user_type']
          );
        }
      }

      filteredAccountUsers.sort((a, b) => {
        const statusA = a[headers['+order_by'] as keyof User];
        const statusB = b[headers['+order_by'] as keyof User];

        if (!statusA || !statusB) {
          return 0;
        }

        if (statusA < statusB) {
          return -1;
        }
        if (statusA > statusB) {
          return 1;
        }
        return 0;
      });

      if (headers['+order'] == 'desc') {
        filteredAccountUsers.reverse();
      }
      return HttpResponse.json({
        data: filteredAccountUsers.slice(
          (page - 1) * pageSize,
          (page - 1) * pageSize + pageSize
        ),
        page,
        pages: Math.ceil(filteredAccountUsers.length / pageSize),
        results: filteredAccountUsers.length,
      });
    }

    // Return default response if 'x-filter' header is not present
    return HttpResponse.json(makeResourcePage(accountUsers));
  }),

  http.get(`*/account/users/${childAccountUser.username}`, () => {
    return HttpResponse.json(childAccountUser);
  }),
  http.get(`*/account/users/${proxyAccountUser.username}`, () => {
    return HttpResponse.json(proxyAccountUser);
  }),
  http.get(`*/account/users/${parentAccountUser.username}`, () => {
    return HttpResponse.json(parentAccountUser);
  }),
  http.get(`*/account/users/${parentAccountNonAdminUser.username}`, () => {
    return HttpResponse.json(parentAccountNonAdminUser);
  }),
  http.get('*/account/users/:user', () => {
    return HttpResponse.json(accountUserFactory.build({ user_type: 'parent' }));
  }),
  http.put<any, Partial<User>>(
    `*/account/users/${parentAccountNonAdminUser.username}`,
    async ({ request }) => {
      const body = await request.json();
      const { restricted } = body;
      if (restricted !== undefined) {
        parentAccountNonAdminUser.restricted = restricted;
      }
      return HttpResponse.json(parentAccountNonAdminUser);
    }
  ),
  http.get(`*/account/users/${childAccountUser.username}/grants`, () => {
    return HttpResponse.json(
      grantsFactory.build({
        global: {
          account_access: 'read_write',
          cancel_account: false,
        },
      })
    );
  }),
  http.get(`*/account/users/${proxyAccountUser.username}/grants`, () => {
    return HttpResponse.json(
      grantsFactory.build({
        global: {
          account_access: 'read_write',
          add_domains: false,
          add_firewalls: false,
          add_images: false,
          add_linodes: false,
          add_longview: false,
          add_nodebalancers: false,
          add_stackscripts: false,
          add_volumes: false,
          add_vpcs: false,
          cancel_account: false,
          longview_subscription: false,
        },
      })
    );
  }),
  http.get(`*/account/users/${parentAccountUser.username}/grants`, () => {
    return HttpResponse.json(
      grantsFactory.build({
        global: {
          cancel_account: false,
          child_account_access: true,
        },
      })
    );
  }),
  http.get(
    `*/account/users/${parentAccountNonAdminUser.username}/grants`,
    () => {
      const grantsResponse = grantsFactory.build({
        global: parentAccountNonAdminUser.restricted
          ? {
              cancel_account: false,
              child_account_access: true,
            }
          : undefined,
      });
      return HttpResponse.json(grantsResponse);
    }
  ),
  http.get('*/account/users/:user/grants', () => {
    return HttpResponse.json(
      grantsFactory.build({
        domain: [],
        firewall: [],
        global: {
          cancel_account: true,
        },
        image: [],
        linode: grantFactory.buildList(6000),
        longview: [],
        nodebalancer: [],
        stackscript: grantFactory.buildList(30),
        volume: grantFactory.buildList(100),
      })
    );
  }),
  http.get('*/account/logins', () => {
    const failedRestrictedAccountLogin = accountLoginFactory.build({
      restricted: true,
      status: 'failed',
    });
    const successfulAccountLogins = accountLoginFactory.buildList(25);

    return HttpResponse.json(
      makeResourcePage([
        failedRestrictedAccountLogin,
        ...successfulAccountLogins,
      ])
    );
  }),
  http.get('*/account/payment-methods', () => {
    const defaultPaymentMethod = paymentMethodFactory.build({
      data: { card_type: 'MasterCard' },
      is_default: true,
    });

    const googlePayPaymentMethod = paymentMethodFactory.build({
      type: 'google_pay',
    });

    const paypalPaymentMethod = paymentMethodFactory.build({
      data: {
        email: 'test@example.com',
        paypal_id: '6781945682',
      },
      type: 'paypal',
    });

    const otherPaymentMethod = paymentMethodFactory.build();

    return HttpResponse.json(
      makeResourcePage([
        defaultPaymentMethod,
        otherPaymentMethod,
        googlePayPaymentMethod,
        paypalPaymentMethod,
      ])
    );
  }),
  http.post('*/seen', () => {
    return HttpResponse.json({});
  }),
  http.get(
    '*/events',
    () => {
      const events = eventFactory.buildList(1, {
        action: 'lke_node_create',
        entity: {
          id: 1,
          label: 'linode-1',
          type: 'linode',
          url: 'https://google.com',
        },
        message:
          'Rebooting this thing and showing an extremely long event message for no discernible reason other than the fairly obvious reason that we want to do some testing of whether or not these messages wrap.',
        percent_complete: 15,
        secondary_entity: {
          id: 1,
          label: 'my config',
          type: 'linode',
          url: 'https://google.com',
        },
        status: 'notification',
      });

      const dbEvents = eventFactory.buildList(1, {
        action: 'database_low_disk_space',
        entity: { id: 999, label: 'database-1', type: 'database' },
        message: 'Low disk space.',
        status: 'notification',
      });
      const dbMigrationEvents = eventFactory.buildList(1, {
        action: 'database_migrate',
        entity: { id: 11, label: 'database-11', type: 'database' },
        message: 'Database migration started.',
        status: 'started',
      });
      const dbMigrationFinishedEvents = eventFactory.buildList(1, {
        action: 'database_migrate',
        entity: { id: 11, label: 'database-11', type: 'database' },
        message: 'Database migration finished.',
        status: 'finished',
      });
      const oldEvents = eventFactory.buildList(20, {
        action: 'account_update',
        percent_complete: 100,
        seen: true,
        status: 'notification',
      });
      const eventWithSpecialCharacters = eventFactory.build({
        action: 'ticket_update',
        entity: {
          id: 10,
          label: 'Ticket name with special characters... (?)',
          type: 'ticket',
        },
        message: 'Ticket name with special characters... (?)',
        percent_complete: 100,
        status: 'notification',
      });
      const placementGroupCreateEvent = eventFactory.buildList(1, {
        action: 'placement_group_create',
        entity: { id: 999, label: 'PG-1', type: 'placement_group' },
        message: 'Placement Group successfully created.',
        percent_complete: 100,
        status: 'notification',
      });
      const placementGroupAssignedEvent = eventFactory.buildList(1, {
        action: 'placement_group_assign',
        entity: { id: 990, label: 'PG-2', type: 'placement_group' },
        message: 'Placement Group successfully assigned.',
        percent_complete: 100,
        secondary_entity: {
          id: 1,
          label: 'My Config',
          type: 'linode',
          url: '/v4/linode/instances/1/configs/1',
        },
        status: 'notification',
      });

      return HttpResponse.json(
        makeResourcePage([
          ...events,
          ...dbMigrationEvents,
          ...dbMigrationFinishedEvents,
          ...dbEvents,
          ...placementGroupAssignedEvent,
          ...placementGroupCreateEvent,
          eventWithSpecialCharacters,
          ...oldEvents,
        ])
      );
    },
    {
      once: false,
    }
  ),

  http.get('*/support/tickets', () => {
    const tickets = supportTicketFactory.buildList(15, {
      severity: 1,
      status: 'open',
    });
    return HttpResponse.json(makeResourcePage(tickets));
  }),
  http.get('*/support/tickets/999', () => {
    const ticket = supportTicketFactory.build({
      closed: new Date().toISOString(),
      id: 999,
    });
    return HttpResponse.json(ticket);
  }),
  http.get('*/support/tickets/:ticketId', ({ params }) => {
    const ticket = supportTicketFactory.build({
      id: Number(params.ticketId),
      severity: 1,
    });
    return HttpResponse.json(ticket);
  }),
  http.get('*/support/tickets/:ticketId/replies', () => {
    const replies = supportReplyFactory.buildList(15);
    return HttpResponse.json(makeResourcePage(replies));
  }),
  http.put('*/longview/plan', () => {
    return HttpResponse.json({});
  }),
  http.get('*/longview/plan', () => {
    const plan = longviewActivePlanFactory.build({});
    return HttpResponse.json(plan);
  }),
  http.get('*/longview/subscriptions', () => {
    const subscriptions = longviewSubscriptionFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(subscriptions));
  }),
  http.post('https://longview.linode.com/fetch', () => {
    return HttpResponse.json({});
  }),
  http.get('*/longview/clients', () => {
    const clients = longviewClientFactory.buildList(10);
    return HttpResponse.json(makeResourcePage(clients));
  }),
  http.post('*/backups/enable/*', () => {
    return HttpResponse.json({});
  }),
  http.get('*/account/settings', () => {
    return HttpResponse.json({
      backups_enabled: true,
      longview_subscription: 'longview-100',
      managed: true,
      maintenance_policy: 'linode/migrate',
      network_helper: true,
      object_storage: 'active',
      tfa_enforced: false,
    });
  }),
  http.put('*/account/settings/*', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json(body as any);
  }),
  http.get('*/tags', () => {
    tagFactory.resetSequenceNumber();
    const tags = tagFactory.buildList(5);
    return HttpResponse.json(makeResourcePage(tags));
  }),
  http.get('*gravatar*', () => {
    return HttpResponse.json({}, { status: 400 });
  }),
  http.get('*linode.com/blog/feed*', () => {
    return HttpResponse.json(null, { status: 400 });
  }),
  http.get('*managed/services', () => {
    const monitors = monitorFactory.buildList(25);
    const downUnresolvedMonitor = monitorFactory.build({
      id: 998,
      status: 'problem',
    });
    const downResolvedMonitor = monitorFactory.build({
      id: 999,
      label: 'Problem',
      status: 'problem',
    });
    return HttpResponse.json(
      makeResourcePage([
        ...monitors,
        downUnresolvedMonitor,
        downResolvedMonitor,
      ])
    );
  }),

  http.post('*/managed/services', async ({ request }) => {
    const body = await request.json();
    const monitor = monitorFactory.build(body as any);
    return HttpResponse.json(monitor);
  }),
  http.put('*/managed/services/:id', async ({ params, request }) => {
    const body = await request.json();
    const payload = body as any;

    return HttpResponse.json(
      monitorFactory.build({
        ...payload,
        id: Number(params.id),
      })
    );
  }),
  http.delete('*/managed/services/:id', () => {
    return HttpResponse.json({});
  }),
  http.get('*managed/stats', () => {
    const stats = managedStatsFactory.build();
    return HttpResponse.json(stats);
  }),
  http.get('*managed/issues', () => {
    const openIssue = managedIssueFactory.build({
      created: DateTime.now().minus({ days: 2 }).toISO(),
      entity: { id: 1 },
      services: [998],
    });
    const closedIssue = managedIssueFactory.build({
      created: DateTime.now().minus({ days: 2 }).toISO(),
      entity: { id: 999 },
      services: [999],
    });
    return HttpResponse.json(makeResourcePage([openIssue, closedIssue]));
  }),
  http.get('*managed/linode-settings', () => {
    return HttpResponse.json(
      makeResourcePage(managedLinodeSettingFactory.buildList(5))
    );
  }),
  http.get('*managed/credentials/sshkey', () => {
    return HttpResponse.json(managedSSHPubKeyFactory.build());
  }),
  http.get('*managed/credentials', () => {
    return HttpResponse.json(makeResourcePage(credentialFactory.buildList(5)));
  }),
  http.post('*managed/credentials', async ({ request }) => {
    const body = await request.json();
    const response = credentialFactory.build({
      ...(body as any),
    });

    return HttpResponse.json(response);
  }),
  http.post('*managed/credentials/:id/revoke', () => {
    return HttpResponse.json({});
  }),
  http.get('*managed/contacts', () => {
    return HttpResponse.json(makeResourcePage(contactFactory.buildList(5)));
  }),
  http.delete('*managed/contacts/:id', () => {
    return HttpResponse.json({});
  }),
  http.put('*managed/contacts/:id', async ({ params, request }) => {
    const body = await request.json();
    const payload = {
      ...(body as any),
      id: Number(params.id),
    };

    return HttpResponse.json(payload);
  }),
  http.post('*managed/contacts', async ({ request }) => {
    const body = await request.json();
    const response = contactFactory.build({
      ...(body as any),
    });
    return HttpResponse.json(response);
  }),
  http.get('*stackscripts/', () => {
    return HttpResponse.json(makeResourcePage(stackScriptFactory.buildList(1)));
  }),

  http.get('*/notifications', () => {
    // pastDueBalance included here merely for ease of testing for Notifications section in the Notifications drawer.
    const pastDueBalance = notificationFactory.build({
      body: null,
      entity: null,
      label: 'past due',
      message: `You have a past due balance of $58.50. Please make a payment immediately to avoid service disruption.`,
      severity: 'critical',
      type: 'payment_due',
      until: null,
      when: null,
    });

    // const gdprNotification = gdprComplianceNotification.build();

    const generalGlobalNotice = {
      body: null,
      entity: null,
      label: "We've updated our policies.",

      message:
        "We've updated our policies. See <a href='https://cloud.linode.com/support'>this page</a> for more information.",
      severity: 'minor',
      type: 'notice',
      until: null,
      when: null,
    };

    const outageNotification = {
      body: null,
      entity: {
        id: 'us-east',
        label: null,
        type: 'region',
        url: '/regions/us-east',
      },
      label: 'There is an issue affecting service in this facility',
      message:
        'We are aware of an issue affecting service in this facility. If you are experiencing service issues in this facility, there is no need to open a support ticket at this time. Please monitor our status blog at https://status.linode.com for further information.  Thank you for your patience and understanding.',
      severity: 'major',
      type: 'outage',
      until: null,
      when: null,
    };

    // const emailBounce = notificationFactory.build({
    //   body: null,
    //   entity: null,
    //   label: 'We are unable to send emails to your billing email address!',
    //   message: 'We are unable to send emails to your billing email address!',
    //   severity: 'major',
    //   type: 'billing_email_bounce',
    //   until: null,
    //   when: null,
    // });

    // const abuseTicket = abuseTicketNotificationFactory.build();

    const migrationNotification = notificationFactory.build({
      entity: { id: 0, label: 'linode-0', type: 'linode' },
      label: 'You have a migration pending!',
      message:
        'You have a migration pending! Your Linode must be offline before starting the migration.',
      severity: 'major',
      type: 'migration_pending',
    });

    const minorSeverityNotification = notificationFactory.build({
      message: 'Testing for minor notification',
      severity: 'minor',
      type: 'notice',
    });

    const criticalSeverityNotification = notificationFactory.build({
      message: 'Testing for critical notification',
      severity: 'critical',
      type: 'notice',
    });

    const balanceNotification = notificationFactory.build({
      message: 'You have an overdue balance!',
      severity: 'major',
      type: 'payment_due',
    });

    const blockStorageMigrationScheduledNotification =
      notificationFactory.build({
        body: 'Your volumes in us-east will be upgraded to NVMe.',
        entity: {
          id: 20,
          label: 'eligibleNow',
          type: 'volume',
          url: '/volumes/20',
        },
        label: 'You have a scheduled Block Storage volume upgrade pending!',
        message:
          'The Linode that the volume is attached to will shut down in order to complete the upgrade and reboot once it is complete. Any other volumes attached to the same Linode will also be upgraded.',
        severity: 'critical',
        type: 'volume_migration_scheduled' as NotificationType,
        until: '2021-10-16T04:00:00',
        when: '2021-09-30T04:00:00',
      });

    const blockStorageMigrationScheduledNotificationUnattached =
      notificationFactory.build({
        body: 'Your volume will be upgraded to NVMe.',
        entity: {
          id: 30,
          label: 'hdd-unattached',
          type: 'volume',
          url: '/volumes/30',
        },
        label: 'You have a scheduled Block Storage volume upgrade pending!',
        message:
          'This unattached volume is scheduled to be migrated to NVMe I think.',
        severity: 'critical',
        type: 'volume_migration_scheduled' as NotificationType,
        until: '2021-10-16T04:00:00',
        when: '2021-09-30T04:00:00',
      });

    const blockStorageMigrationImminentNotification = notificationFactory.build(
      {
        body: 'Your volumes in us-east will be upgraded to NVMe.',
        entity: {
          id: 2,
          label: 'example-upgrading',
          type: 'volume',
          url: '/volumes/2',
        },
        label: 'You have a scheduled Block Storage volume upgrade pending!',
        message:
          'The Linode that the volume is attached to will shut down in order to complete the upgrade and reboot once it is complete. Any other volumes attached to the same Linode will also be upgraded.',
        severity: 'major',
        type: 'volume_migration_imminent' as NotificationType,
        until: '2021-10-16T04:00:00',
        when: '2021-09-30T04:00:00',
      }
    );

    return HttpResponse.json(
      makeResourcePage([
        pastDueBalance,
        ...notificationFactory.buildList(1),
        // gdprNotification,
        generalGlobalNotice,
        outageNotification,
        minorSeverityNotification,
        criticalSeverityNotification,
        // abuseTicket,
        // emailBounce,
        migrationNotification,
        balanceNotification,
        blockStorageMigrationScheduledNotification,
        blockStorageMigrationImminentNotification,
        blockStorageMigrationScheduledNotificationUnattached,
      ])
    );
  }),

  http.post('*/networking/vlans', () => {
    return HttpResponse.json({});
  }),
  http.post<{}, { prefix_length: number }>(
    '*/networking/ipv6/ranges',
    async ({ request }) => {
      const body = await request.json();
      const range = body?.['prefix_length'];
      return HttpResponse.json({ range, route_target: '2001:DB8::0000' });
    }
  ),
  http.post('*/networking/ips/assign', () => {
    return HttpResponse.json({});
  }),
  http.post('*/account/payments', () => {
    return HttpResponse.json(creditPaymentResponseFactory.build());
  }),
  http.get('*/profile/tokens', () => {
    return HttpResponse.json(makeResourcePage(appTokenFactory.buildList(30)));
  }),
  http.post<any, TokenRequest>('*/profile/tokens', async ({ request }) => {
    const body = await request.json();
    const data = body;
    return HttpResponse.json(appTokenFactory.build(data));
  }),
  http.put<any, Partial<TokenRequest>>(
    '*/profile/tokens/:id',
    async ({ params, request }) => {
      const body = await request.json();
      const data = body;
      return HttpResponse.json(
        appTokenFactory.build({ id: Number(params.id), ...data })
      );
    }
  ),
  http.delete('*/profile/tokens/:id', () => {
    return HttpResponse.json({});
  }),
  http.get('*/v4*/account/betas', () => {
    return HttpResponse.json(
      makeResourcePage([
        ...accountBetaFactory.buildList(5),
        accountBetaFactory.build({
          ended: DateTime.now().minus({ days: 5 }).toISO(),
          enrolled: DateTime.now().minus({ days: 20 }).toISO(),
          started: DateTime.now().minus({ days: 30 }).toISO(),
        }),
        accountBetaFactory.build({
          ended: DateTime.now().plus({ days: 5 }).toISO(),
          enrolled: undefined,
          started: DateTime.now().minus({ days: 30 }).toISO(),
        }),
      ])
    );
  }),
  http.get('*/v4*/account/betas/:id', ({ params }) => {
    if (params.id !== 'undefined') {
      return HttpResponse.json(
        accountBetaFactory.build({ id: params.id as string })
      );
    }
    return HttpResponse.json({}, { status: 404 });
  }),
  http.get('*/v4*/betas', () => {
    return HttpResponse.json(makeResourcePage(betaFactory.buildList(5)));
  }),
  http.get('*/v4*/betas/:id', ({ params }) => {
    const id = params.id.toString();
    if (params.id !== 'undefined') {
      return HttpResponse.json(betaFactory.build({ id }));
    }
    return HttpResponse.json({}, { status: 404 });
  }),
  http.get('*regions/availability', () => {
    return HttpResponse.json(
      makeResourcePage([
        regionAvailabilityFactory.build({
          plan: 'g6-standard-6',
          region: 'us-east',
        }),
        regionAvailabilityFactory.build({
          plan: 'g6-standard-7',
          region: 'us-east',
        }),
        regionAvailabilityFactory.build({
          plan: 'g6-dedicated-5',
          region: 'us-central',
        }),
        regionAvailabilityFactory.build({
          plan: 'g6-dedicated-6',
          region: 'us-central',
        }),
      ])
    );
  }),
  http.get('*regions/:regionId/availability', ({ params }) => {
    const selectedRegion = params.regionId as string;

    return HttpResponse.json([
      regionAvailabilityFactory.build({
        plan: 'g6-standard-6',
        region: selectedRegion,
      }),
      regionAvailabilityFactory.build({
        plan: 'g6-standard-7',
        region: selectedRegion,
      }),
      regionAvailabilityFactory.build({
        plan: 'premium-32',
        region: selectedRegion,
        available: false, // Mock for when a premium plan is not available or sold out in a region.
      }),
      // MTC plans are region-specific. The supported regions list below is hardcoded for testing purposes and will expand over time.
      // The availability of MTC plans is fully handled by this endpoint, which determines the plan's availability status (true/false) for the selected region.
      ...(['no-osl-1', 'us-iad', 'us-iad-2'].includes(selectedRegion)
        ? [
            regionAvailabilityFactory.build({
              available: true, // In supported regions, this can be `true` (plan available) or `false` (plan sold-out).
              plan: 'g8-premium-128-ht',
              region: selectedRegion,
            }),
          ]
        : [
            regionAvailabilityFactory.build({
              available: false, // In unsupported region, this will always be `false` (Plan not offered/not available).
              plan: 'g8-premium-128-ht',
              region: selectedRegion,
            }),
          ]),
    ]);
  }),

  // Placement Groups
  http.get('*/placement/groups', () => {
    return HttpResponse.json(
      makeResourcePage([
        placementGroupFactory.build({
          id: 1,
          is_compliant: true,
          members: [1, 2, 3, 4, 5, 6, 7, 8, 43].map((linode) => ({
            is_compliant: true,
            linode_id: linode,
          })),
          placement_group_policy: 'strict',
          placement_group_type: 'anti_affinity:local',
          region: 'us-east',
        }),
        placementGroupFactory.build({
          id: 2,
          is_compliant: true,
          members: [
            {
              is_compliant: true,
              linode_id: 9,
            },
            {
              is_compliant: true,
              linode_id: 10,
            },
            {
              is_compliant: true,
              linode_id: 11,
            },
          ],
          placement_group_policy: 'strict',
          placement_group_type: 'affinity:local',
          region: 'us-west',
        }),
        placementGroupFactory.build({
          id: 3,
          is_compliant: true,
          members: [
            {
              is_compliant: true,
              linode_id: 12,
            },
          ],
          placement_group_policy: 'strict',
          placement_group_type: 'affinity:local',
          region: 'ca-central',
        }),
      ])
    );
  }),
  http.get('*/placement/groups/:placementGroupId', ({ params }) => {
    if (params.placementGroupId === 'undefined') {
      return HttpResponse.json({}, { status: 404 });
    }

    return HttpResponse.json(
      placementGroupFactory.build({
        id: 1,
      })
    );
  }),
  http.post('*/placement/groups', async ({ request }) => {
    const reqBody = await request.json();
    const body = reqBody as any;
    const response = placementGroupFactory.build({
      ...body,
    });

    return HttpResponse.json(response);
  }),
  http.put(
    '*/placement/groups/:placementGroupId',
    async ({ params, request }) => {
      const body = await request.json();

      if (params.placementGroupId === '-1') {
        return HttpResponse.json({}, { status: 404 });
      }

      const response = placementGroupFactory.build({
        ...(body as any),
      });

      return HttpResponse.json(response);
    }
  ),
  http.delete('*/placement/groups/:placementGroupId', ({ params }) => {
    if (params.placementGroupId === '-1') {
      return HttpResponse.json({}, { status: 404 });
    }

    return HttpResponse.json({});
  }),
  http.post(
    '*/placement/groups/:placementGroupId/assign',
    async ({ params, request }) => {
      const body = await request.json();

      if (params.placementGroupId === '-1') {
        return HttpResponse.json({}, { status: 404 });
      }

      const response = placementGroupFactory.build({
        id: Number(params.placementGroupId) || -1,
        label: 'pg-1',
        members: [
          {
            is_compliant: true,
            linode_id: 1,
          },
          {
            is_compliant: true,
            linode_id: 2,
          },
          {
            is_compliant: true,
            linode_id: 3,
          },
          {
            is_compliant: true,
            linode_id: 4,
          },
          {
            is_compliant: true,
            linode_id: 5,
          },
          {
            is_compliant: true,
            linode_id: 6,
          },
          {
            is_compliant: true,
            linode_id: 7,
          },
          {
            is_compliant: true,
            linode_id: 8,
          },
          {
            is_compliant: false,
            linode_id: 43,
          },
          {
            is_compliant: true,
            linode_id: (body as any).linodes[0],
          },
        ],
        placement_group_type: 'anti_affinity:local',
      });

      return HttpResponse.json(response);
    }
  ),
  http.post('*/placement/groups/:placementGroupId/unassign', ({ params }) => {
    if (params.placementGroupId === '-1') {
      return HttpResponse.json({}, { status: 404 });
    }

    const response = placementGroupFactory.build({
      id: Number(params.placementGroupId) || -1,
      label: 'pg-1',
      members: [
        {
          is_compliant: true,
          linode_id: 1,
        },

        {
          is_compliant: true,
          linode_id: 2,
        },
        {
          is_compliant: true,
          linode_id: 3,
        },
        {
          is_compliant: true,
          linode_id: 4,
        },
        {
          is_compliant: true,
          linode_id: 5,
        },
        {
          is_compliant: true,
          linode_id: 6,
        },
        {
          is_compliant: true,
          linode_id: 7,
        },
        {
          is_compliant: true,
          linode_id: 8,
        },
        {
          is_compliant: false,
          linode_id: 43,
        },
      ],
      placement_group_type: 'anti_affinity:local',
    });

    return HttpResponse.json(response);
  }),
  http.post(
    '*/monitor/services/:service_type/alert-definitions',
    async ({ request }) => {
      const types: AlertDefinitionType[] = ['system', 'user'];
      const status: AlertStatusType[] = ['enabled', 'disabled'];
      const severity: AlertSeverityType[] = [0, 1, 2, 3];
      const users = ['user1', 'user2', 'user3'];
      const serviceTypes: CloudPulseServiceType[] = ['linode', 'dbaas'];
      const reqBody = await request.json();
      const response = alertFactory.build({
        ...(reqBody as CreateAlertDefinitionPayload),
        created_by: pickRandom(users),
        service_type: pickRandom(serviceTypes),
        severity: pickRandom(severity),
        status: pickRandom(status),
        type: pickRandom(types),
        updated_by: pickRandom(users),
      });
      return HttpResponse.json(response);
    }
  ),
  http.post(
    '*/monitor/services/:service_type/alert-definitions/:id/clone',
    async ({ params, request }) => {
      const reqBody = await request.json();

      const serviceType = params.service_type as CloudPulseServiceType;
      const response = alertFactory.build({
        ...(reqBody as CreateAlertDefinitionPayload),
        created_by: 'user1',
        id: Number(params.id) + 1000,
        service_type: serviceType,
        type: 'user',
        updated_by: 'user1',
      });

      return HttpResponse.json(response);
    }
  ),
  http.get(
    '*/monitor/services/:serviceType/alert-definitions',
    async ({ params }) => {
      const serviceType = params.serviceType;
      alertFactory.resetSequenceNumber();
      return HttpResponse.json({
        data: [
          // System alert mock for the channel-routing POC (id 910 linode, 911 dbaas)
          alertFactory.build({
            id: serviceType === 'dbaas' ? 911 : 910,
            label:
              serviceType === 'dbaas' ? 'System Alert-911' : 'System Alert-910',
            created_by: 'system',
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
            scope: 'account',
            type: 'system',
            alert_channels: (
              systemAlertChannelIds.get(serviceType === 'dbaas' ? 911 : 910) ??
              []
            ).map((channelId) => ({
              id: channelId,
              label: 'System channel',
              type: 'alert-channel' as const,
              url: '',
            })),
          }),
          ...alertFactory.buildList(18, {
            rule_criteria: {
              rules: alertRulesFactory.buildList(2),
            },
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
          }),
          // Mocked 2 alert definitions associated with mock Linode IDs '1004' and '1007'
          // (aclp-supported-region-only-aclp-alerts-linode & aclp-supported-region-both-alerts-linode)
          ...alertFactory.buildList(2, {
            rule_criteria: {
              rules: alertRulesFactory.buildList(2),
            },
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
          }),
          ...alertFactory.buildList(6, {
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
            type: 'user',
            scope: 'account',
          }),
          ...alertFactory.buildList(6, {
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
            type: 'user',
            scope: 'region',
            regions: ['us-east'],
          }),
          ...alertFactory.buildList(6, {
            service_type: serviceType === 'dbaas' ? 'dbaas' : 'linode',
            type: 'user',
            scope: 'entity',
            regions: ['us-east'],
          }),
        ],
      });
    }
  ),
  http.get('*/monitor/alert-definitions', async () => {
    const customAlerts = alertFactory.buildList(10, {
      created_by: 'user1',
      severity: 0,
      type: 'user',
      updated: '2021-10-16T04:00:00',
      updated_by: 'user1',
    });
    const customAlertsWithServiceType = alertFactory.buildList(10, {
      created_by: 'user1',
      service_type: 'dbaas',
      severity: 1,
      type: 'user',
      updated_by: 'user1',
    });
    const defaultAlerts = alertFactory.buildList(15);
    const defaultAlertsWithServiceType = alertFactory.buildList(7, {
      service_type: 'dbaas',
      severity: 3,
    });
    const alerts = [
      // System alert mocks for the channel-routing POC (ids 910/911)
      alertFactory.build({
        id: 910,
        label: 'System Alert-910',
        created_by: 'system',
        service_type: 'linode',
        scope: 'account',
        type: 'system',
        alert_channels: (systemAlertChannelIds.get(910) ?? []).map(
          (channelId) => ({
            id: channelId,
            label: 'System channel',
            type: 'alert-channel' as const,
            url: '',
          })
        ),
      }),
      alertFactory.build({
        id: 911,
        label: 'System Alert-911',
        created_by: 'system',
        service_type: 'dbaas',
        scope: 'account',
        type: 'system',
        alert_channels: (systemAlertChannelIds.get(911) ?? []).map(
          (channelId) => ({
            id: channelId,
            label: 'System channel',
            type: 'alert-channel' as const,
            url: '',
          })
        ),
      }),
      ...defaultAlerts,
      ...alertFactory.buildList(8, {
        created_by: 'user1',
        service_type: 'linode',
        status: 'disabled',
        type: 'user',
        updated_by: 'user1',
      }),
      ...customAlerts,
      ...defaultAlertsWithServiceType,
      ...alertFactory.buildList(3),
      ...alertFactory.buildList(36, {
        status: 'disabled',
        tags: ['tag-3'],
        updated: '2021-10-16T04:00:00',
      }),
      ...customAlertsWithServiceType,
      ...alertFactory.buildList(2, {
        created_by: 'user1',
        service_type: 'linode',
        status: 'provisioning',
        tags: ['tag-1', 'tag-2'],
        type: 'user',
        updated_by: 'user1',
      }),
      ...alertFactory.buildList(2, {
        created_by: 'user1',
        service_type: 'linode',
        status: 'failed',
        tags: ['tag-1', 'tag-2'],
        type: 'user',
        updated_by: 'user1',
      }),
      alertFactory.build({
        id: 999,
        label: 'Firewall - testing',
        service_type: 'firewall',
        type: 'user',
        scope: 'account',
        created_by: 'user1',
        rule_criteria: {
          rules: [firewallMetricRulesFactory.build()],
        },
      }),
      alertFactory.build({
        id: 550,
        label: 'Object Storage - testing',
        type: 'user',
        service_type: 'objectstorage',
      }),
      alertFactory.build({
        id: 300,
        type: 'user',
        label: 'block-storage - testing',
        service_type: 'blockstorage',
        rule_criteria: {
          rules: [blockStorageMetricCriteria.build()],
        },
      }),
      alertFactory.build({
        id: 650,
        label: 'Firewall - nodebalancer',
        type: 'user',
        service_type: 'firewall',
        rule_criteria: {
          rules: [firewallNodebalancerMetricCriteria.build()],
        },
      }),
      alertFactory.build({
        id: 340,
        label: 'Firewall-nodebalancer-system',
        type: 'system',
        service_type: 'firewall',
        rule_criteria: {
          rules: [
            firewallNodebalancerMetricCriteria.build({ dimension_filters: [] }),
          ],
        },
      }),
      alertFactory.build({
        id: 123,
        label: 'Firewall-linode-system',
        type: 'system',
        service_type: 'firewall',
        rule_criteria: {
          rules: [firewallMetricRulesFactory.build()],
        },
      }),
      alertFactory.build({
        id: 494,
        label: 'Logs-alert',
        service_type: 'logs',
        type: 'user',
      }),
      alertFactory.build({
        id: 701,
        label: 'Inference - Token Usage',
        service_type: 'inference',
        type: 'user',
        scope: 'entity',
        rule_criteria: {
          rules: [
            {
              label: 'Token Usage',
              metric: 'inference_tokens_total',
              unit: 'count',
              aggregate_function: 'sum',
              operator: 'gt',
              threshold: 120,
              dimension_filters: [
                {
                  label: 'Model Name',
                  dimension_label: 'model_id',
                  operator: 'eq',
                  value: 'qwen3-4b',
                },
              ],
            },
          ],
        },
        group_by: ['entity_id'],
      }),
      alertFactory.build({
        id: 702,
        label: 'Inference - Request Volume',
        service_type: 'inference',
        type: 'user',
        scope: 'entity',
        rule_criteria: {
          rules: [
            {
              label: 'Request Volume',
              metric: 'inference_requests_successful_total',
              unit: 'count',
              aggregate_function: 'sum',
              operator: 'gt',
              threshold: 100,
              dimension_filters: [
                {
                  label: 'Model Name',
                  dimension_label: 'model_id',
                  operator: 'in',
                  value: 'qwen3-4b,qwen3-8b',
                },
                {
                  label: 'Outcome',
                  dimension_label: 'outcome',
                  operator: 'eq',
                  value: 'success',
                },
              ],
            },
          ],
        },
        group_by: ['entity_id'],
      }),
      ...alertFactory.buildList(3, { status: 'enabling', type: 'user' }),
      ...alertFactory.buildList(3, { status: 'disabling', type: 'user' }),
      ...alertFactory.buildList(3, { status: 'provisioning', type: 'user' }),
    ];
    return HttpResponse.json(makeResourcePage(alerts));
  }),
  http.get(
    '*/monitor/services/:serviceType/alert-definitions/:id',
    ({ params }) => {
      if (params.id === '999' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            scope: 'entity',
            id: 999,
            label: 'Firewall - testing',
            service_type: 'firewall',
            type: 'user',
            rule_criteria: {
              rules: [firewallMetricRulesFactory.build()],
            },
            group_by: ['entity_id', 'interface_id'],
          })
        );
      }
      if (params.id === '550' && params.serviceType === 'objectstorage') {
        return HttpResponse.json(
          alertFactory.build({
            id: 550,
            type: 'user',
            label: 'object-storage -testing',
            service_type: 'objectstorage',
            rule_criteria: {
              rules: [objectStorageMetricCriteria.build()],
            },
            group_by: ['endpoint', 'request_type'],
          })
        );
      }
      if (params.id === '300' && params.serviceType === 'blockstorage') {
        return HttpResponse.json(
          alertFactory.build({
            id: 300,
            type: 'user',
            label: 'block-storage - testing',
            service_type: 'blockstorage',
            rule_criteria: {
              rules: [blockStorageMetricCriteria.build()],
            },
            group_by: ['entity_id', 'linode_id'],
          })
        );
      }
      if (params.id === '650' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            id: 650,
            label: 'Firewall - nodebalancer',
            type: 'user',
            scope: 'entity',
            service_type: 'firewall',
            rule_criteria: {
              rules: [firewallNodebalancerMetricCriteria.build()],
            },
          })
        );
      }
      if (params.id === '340' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            id: 340,
            label: 'Firewall - nodebalancer - system',
            type: 'system',
            service_type: 'firewall',
            rule_criteria: {
              rules: [
                firewallNodebalancerMetricCriteria.build({
                  dimension_filters: [],
                }),
              ],
            },
          })
        );
      }
      if (params.id === '123' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            id: 123,
            label: 'Firewall-linode-system',
            type: 'system',
            service_type: 'firewall',
            rule_criteria: {
              rules: [firewallMetricRulesFactory.build()],
            },
          })
        );
      }
      if (params.id === '494' && params.serviceType === 'logs') {
        return HttpResponse.json(
          alertFactory.build({
            id: 494,
            label: 'Logs-alert',
            service_type: 'logs',
            type: 'user',
            rule_criteria: {
              rules: [logsAlertMetricCriteria.build()],
            },
          })
        );
      }
      if (params.id === '701' && params.serviceType === 'inference') {
        return HttpResponse.json(
          alertFactory.build({
            id: 701,
            label: 'Inference - Token Usage',
            service_type: 'inference',
            type: 'user',
            scope: 'entity',
            rule_criteria: {
              rules: [
                {
                  label: 'Token Usage',
                  metric: 'inference_tokens_total',
                  unit: 'count',
                  aggregate_function: 'sum',
                  operator: 'gt',
                  threshold: 120,
                  dimension_filters: [
                    {
                      label: 'Model Name',
                      dimension_label: 'model_id',
                      operator: 'eq',
                      value: 'qwen3-4b',
                    },
                  ],
                },
              ],
            },
            group_by: ['entity_id'],
          })
        );
      }
      if (params.id === '702' && params.serviceType === 'inference') {
        return HttpResponse.json(
          alertFactory.build({
            id: 702,
            label: 'Inference - Request Volume',
            service_type: 'inference',
            type: 'user',
            scope: 'entity',
            rule_criteria: {
              rules: [
                {
                  label: 'Request Volume',
                  metric: 'inference_requests_successful_total',
                  unit: 'count',
                  aggregate_function: 'sum',
                  operator: 'gt',
                  threshold: 100,
                  dimension_filters: [
                    {
                      label: 'Model Name',
                      dimension_label: 'model_id',
                      operator: 'in',
                      value: 'qwen3-4b,qwen3-8b',
                    },
                    {
                      label: 'Outcome',
                      dimension_label: 'outcome',
                      operator: 'eq',
                      value: 'success',
                    },
                  ],
                },
              ],
            },
            group_by: ['entity_id'],
          })
        );
      }
      // System alert mocks for the channel-routing POC
      if (params.id === '910' || params.id === '911') {
        return HttpResponse.json(
          alertFactory.build({
            id: Number(params.id),
            label: `System Alert-${params.id}`,
            created_by: 'system',
            service_type: params.serviceType === 'dbaas' ? 'dbaas' : 'linode',
            scope: 'account',
            type: 'system',
            alert_channels: (
              systemAlertChannelIds.get(Number(params.id)) ?? []
            ).map((channelId) => ({
              id: channelId,
              label: 'System channel',
              type: 'alert-channel' as const,
              url: '',
            })),
          })
        );
      }
      if (params.id !== undefined) {
        return HttpResponse.json(
          alertFactory.build({
            id: Number(params.id),
            rule_criteria: {
              rules: [
                ...alertRulesFactory.buildList(2, {
                  dimension_filters: alertDimensionsFactory.buildList(2),
                }),
                ...alertRulesFactory.buildList(1, { dimension_filters: [] }),
              ],
            },
            service_type: params.serviceType === 'linode' ? 'linode' : 'dbaas',
            type: 'user',
            scope: pickRandom(['account', 'region', 'entity']),
            status: pickRandom([
              'enabled',
              'disabled',
              'enabling',
              'disabling',
              'provisioning',
            ]),
          })
        );
      }
      return HttpResponse.json({}, { status: 404 });
    }
  ),
  http.put(
    '*/monitor/services/:serviceType/alert-definitions/:id',
    async ({ params, request }) => {
      if (params.id === '999' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            id: 999,
            label: 'Firewall - testing',
            service_type: 'firewall',
            type: 'user',
            scope: 'account',
            rule_criteria: {
              rules: [firewallMetricRulesFactory.build()],
            },
          })
        );
      }
      if (params.id === '550' && params.serviceType === 'objectstorage') {
        return HttpResponse.json(
          alertFactory.build({
            id: 550,
            label: 'object-storage -testing',
            type: 'user',
            rule_criteria: {
              rules: [objectStorageMetricCriteria.build()],
            },
            service_type: 'objectstorage',
          })
        );
      }
      if (params.id === '300' && params.serviceType === 'blockstorage') {
        return HttpResponse.json(
          alertFactory.build({
            id: 300,
            type: 'user',
            label: 'block-storage - testing',
            service_type: 'blockstorage',
            rule_criteria: {
              rules: [blockStorageMetricCriteria.build()],
            },
          })
        );
      }
      if (params.id === '650' && params.serviceType === 'firewall') {
        return HttpResponse.json(
          alertFactory.build({
            id: 650,
            label: 'Firewall - nodebalancer',
            type: 'user',
            scope: 'entity',
            service_type: 'firewall',
            rule_criteria: {
              rules: [firewallNodebalancerMetricCriteria.build()],
            },
          })
        );
      }
      // System alert mocks for the channel-routing POC; persist channel_ids
      if (params.id === '910' || params.id === '911') {
        const body = (await request.json()) as any;
        systemAlertChannelIds.set(Number(params.id), body.channel_ids ?? []);
        return HttpResponse.json(
          alertFactory.build({
            id: Number(params.id),
            label: `System Alert-${params.id}`,
            created_by: 'system',
            service_type: params.serviceType === 'dbaas' ? 'dbaas' : 'linode',
            scope: 'account',
            type: 'system',
            alert_channels: (body.channel_ids ?? []).map(
              (channelId: number) => ({
                id: channelId,
                label: 'System channel',
                type: 'alert-channel' as const,
                url: '',
              })
            ),
          })
        );
      }
      const body: any = request.json();
      return HttpResponse.json(
        alertFactory.build({
          id: Number(params.id),
          label: `Alert-${params.id}`,
          status: body.status === 'enabled' ? 'disabled' : 'enabled',
        }),
        {
          status: 200,
        }
      );
    }
  ),
  http.delete('*/monitor/services/:serviceType/alert-definitions/:id', () => {
    return HttpResponse.json({});
  }),
  http.get(
    '*/monitor/services/:serviceType/alert-definitions/:id/entities',
    ({ params }) => {
      const alertId = params.id;
      const serviceType = params.serviceType;

      // Return mock entities based on alert ID and service type
      let entities;

      // Specific alert entities to match the mocked alerts above
      if (alertId === '999' && serviceType === 'firewall') {
        // Firewall alert with 3 linodes
        entitiesFactory.resetSequenceNumber();
        entities = entitiesFactory.buildList(3, {
          type: 'linode',
        });
      } else if (alertId === '550' && serviceType === 'objectstorage') {
        // Object storage alert with buckets
        entities = [
          entitiesFactory.build({
            id: 'obj-bucket-804.ap-west.linodeobjects.com',
            label: 'bucket-804',
            type: 'object_storage_bucket',
            url: '/v4/object-storage/buckets/ap-west/bucket-804',
          }),
          entitiesFactory.build({
            id: 'obj-bucket-230.us-iad.linodeobjects.com',
            label: 'bucket-230',
            type: 'object_storage_bucket',
            url: '/v4/object-storage/buckets/us-iad/bucket-230',
          }),
        ];
      } else if (alertId === '300' && serviceType === 'blockstorage') {
        // Block storage alert with 10 volumes
        entitiesFactory.resetSequenceNumber();
        entities = entitiesFactory.buildList(10, {
          type: 'volume',
        });
      } else if (alertId === '650' && serviceType === 'firewall') {
        // Firewall alert for nodebalancer
        entities = [
          entitiesFactory.build({
            id: '25',
            label: 'NodeBalancer-25',
            type: 'nodebalancer',
            url: '/v4/nodebalancers/25',
          }),
        ];
      } else if (alertId === '340' && serviceType === 'firewall') {
        // Firewall alert for nodebalancer (system)
        entities = [
          entitiesFactory.build({
            id: '25',
            label: 'NodeBalancer-25',
            type: 'nodebalancer',
            url: '/v4/nodebalancers/25',
          }),
        ];
      } else if (alertId === '123' && serviceType === 'firewall') {
        // Firewall alert for linodes
        entities = [
          entitiesFactory.build({
            id: '1',
            label: 'Linode-1',
            type: 'linode',
            url: '/v4/linode/instances/1',
          }),
          entitiesFactory.build({
            id: '4',
            label: 'Linode-4',
            type: 'linode',
            url: '/v4/linode/instances/4',
          }),
        ];
      } else if (alertId === '494' && serviceType === 'logs') {
        entitiesFactory.resetSequenceNumber();
        entities = [
          entitiesFactory.build({
            id: '1',
            label: 'delivery-1',
            type: 'logs',
            url: '/v4/logs/instances/1',
          }),
          entitiesFactory.build({
            id: '2',
            label: 'delivery-2',
            type: 'logs',
            url: '/v4/logs/instances/2',
          }),
        ];
      } else if (
        (alertId === '701' || alertId === '702') &&
        serviceType === 'inference'
      ) {
        // Inference alerts: entities are API keys (match api-keys mock IDs)
        entities = [
          entitiesFactory.build({
            id: '2441',
            label: 'apikeyaug19',
            type: 'inference',
            url: '/v4beta/inference/api-keys/2441',
          }),
          entitiesFactory.build({
            id: '1215',
            label: 'test_apikey',
            type: 'inference',
            url: '/v4beta/inference/api-keys/1215',
          }),
        ];
      } else if (serviceType === 'linode') {
        // Default linode entities for generic alerts
        entitiesFactory.resetSequenceNumber();
        entities = entitiesFactory.buildList(6, {
          type: 'linode',
        });
      } else if (serviceType === 'dbaas') {
        // Default database entities
        entitiesFactory.resetSequenceNumber();
        entities = entitiesFactory.buildList(3, {
          type: 'database',
        });
      } else {
        // Generic entities for other service types
        entitiesFactory.resetSequenceNumber();
        entities = entitiesFactory.buildList(5);
      }

      return HttpResponse.json(makeResourcePage(entities));
    }
  ),
  http.get('*/monitor/alert-channels', () => {
    const notificationChannels = notificationChannelFactory.buildList(3);
    notificationChannels.push(
      notificationChannelFactory.build({
        id: 5,
        label: 'Email test channel',
        updated: '2023-11-05T04:00:00',
        updated_by: 'user3',
        created_by: 'admin',
        details: {
          email: {
            usernames: ['user1', 'user2'],
            recipient_type: 'user',
          },
        },
        alerts: {
          alert_count: 0,
          type: 'alerts-definitions',
          url: 'monitor/alert-channels/{id}/alerts',
        },
      })
    );
    notificationChannels.push(
      notificationChannelFactory.build({
        id: 900,
        label: 'System channel',
        created_by: 'system',
        type: 'system',
      })
    );
    notificationChannels.push(...webhookNotificationChannels);
    notificationChannels.push(...notificationChannelFactory.buildList(3));
    return HttpResponse.json(makeResourcePage(notificationChannels));
  }),
  http.post('*/monitor/alert-channels', async ({ request }) => {
    const body = await request.json();
    const payload = body as any;
    return HttpResponse.json(
      notificationChannelFactory.build({
        label: payload.label,
        channel_type: payload.channel_type,
        details: payload.details,
      })
    );
  }),
  http.post('*/monitor/alert-channels/verify', async ({}) => {
    return HttpResponse.json({
      webhook: {
        http_status: 200,
        response:
          'Webhook connection test succeeded. Notifications can be delivered to the configured endpoint.',
      },
    });
  }),
  http.put('*/monitor/alert-channels/:id', () => {
    return HttpResponse.json(notificationChannelFactory.build());
  }),
  http.get('*/monitor/alert-channels/:id', ({ params }) => {
    if (params.id === undefined) {
      return HttpResponse.json({}, { status: 404 });
    }
    if (params.id === '5') {
      return HttpResponse.json(
        notificationChannelFactory.build({
          id: 5,
          label: 'Email test channel',
          updated: '2023-11-05T04:00:00',
          updated_by: 'user3',
          created_by: 'admin',
          type: 'user',
          channel_type: 'email',
          details: {
            email: {
              recipient_type: 'user',
              usernames: [
                'reallyreallylongusername1',
                'user2',
                'longusernameuser3',
                'longusernameuser4',
                'user5',
                'longusernameuser6',
                'longusernameuser7',
                'user8',
                'user9',
                'user10',
              ],
            },
          },
        })
      );
    }
    if (params.id === '900') {
      return HttpResponse.json(
        notificationChannelFactory.build({
          id: 900,
          label: 'System channel',
          created_by: 'system',
          type: 'system',
        })
      );
    }
    const webhookChannel = webhookNotificationChannels.find(
      ({ id }) => String(id) === params.id
    );
    if (webhookChannel) {
      return HttpResponse.json(webhookChannel);
    }
    return HttpResponse.json(
      notificationChannelFactory.build({
        label: 'Test channel',
        updated: '2023-11-05T04:00:00',
        updated_by: 'user3',
        created_by: 'admin',
        type: 'user',
        channel_type: 'email',
        details: {
          email: {
            usernames: ['ChildUser', 'NonAdminUser'],
          },
        },
      })
    );
  }),
  http.delete('*/v4beta/monitor/alert-channels/:channelId', () => {
    return HttpResponse.json({});
  }),
  http.get('*/monitor/alert-channels/:id/alerts', ({ params }) => {
    if (params.id === 'undefined') {
      return HttpResponse.json({}, { status: 404 });
    }
    if (params.id === '5') {
      return HttpResponse.json(makeResourcePage([]));
    }
    const alerts = notificationChannelAlertsFactory.buildList(84);
    const dbaasalerts = notificationChannelAlertsFactory.buildList(2, {
      service_type: 'dbaas',
    });
    const volumeAlerts = notificationChannelAlertsFactory.buildList(3, {
      service_type: 'blockstorage',
    });
    alerts.push(...volumeAlerts);
    alerts.push(...dbaasalerts);
    return HttpResponse.json(makeResourcePage(alerts));
  }),
  http.get('*/monitor/services', () => {
    const response: ServiceTypesList = {
      data: [
        serviceTypesFactory.build({
          label: 'Linodes',
          service_type: 'linode',
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
        serviceTypesFactory.build({
          label: 'Databases',
          service_type: 'dbaas',
          alert: {
            evaluation_period_seconds: [300, 600],
            polling_interval_seconds: [300, 600],
          },
        }),
        serviceTypesFactory.build({
          label: 'AI Inference',
          service_type: 'inference',
          alert: {
            evaluation_period_seconds: [300, 600],
            polling_interval_seconds: [300, 600],
          },
        }),
        serviceTypesFactory.build({
          label: 'Nodebalancers',
          service_type: 'nodebalancer',
          regions: 'us-iad,us-east',
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
        serviceTypesFactory.build({
          label: 'Firewalls',
          service_type: 'firewall',
          regions: 'us-iad,us-east',
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
        serviceTypesFactory.build({
          label: 'Object Storage',
          service_type: 'objectstorage',
          regions: 'us-iad,us-east',
          alert: serviceAlertFactory.build({
            scope: ['entity', 'account', 'region'],
          }),
        }),
        serviceTypesFactory.build({
          label: 'Volumes',
          service_type: 'blockstorage',
          regions: 'us-iad,us-east',
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
        serviceTypesFactory.build({
          label: 'LKE Enterprise',
          service_type: 'lke',
          regions: 'us-iad,us-east',
          alert: serviceAlertFactory.build({
            scope: ['entity', 'account', 'region'],
          }),
        }),
        serviceTypesFactory.build({
          label: 'Network Load Balancers',
          service_type: 'netloadbalancer',
          regions: 'us-iad,us-east,eu-west',
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
        serviceTypesFactory.build({
          label: 'Logs',
          service_type: 'logs',
          regions: undefined,
          alert: serviceAlertFactory.build({ scope: ['entity'] }),
        }),
      ],
    };

    return HttpResponse.json(response);
  }),
  http.get('*/monitor/services/:serviceType', ({ params }) => {
    const serviceType = params.serviceType as CloudPulseServiceType;
    const serviceTypesMap: Record<CloudPulseServiceType, string> = {
      ai: 'AI',
      inference: 'AI Inference',
      linode: 'Linode',
      dbaas: 'Databases',
      nodebalancer: 'NodeBalancers',
      firewall: 'Firewalls',
      objectstorage: 'Object Storage',
      blockstorage: 'Volumes',
      lke: 'LKE Enterprise',
      netloadbalancer: 'Network Load Balancers',
      logs: 'Logs',
    };
    const response = serviceTypesFactory.build({
      service_type: `${serviceType}`,
      label: serviceTypesMap[serviceType],
      alert: serviceAlertFactory.build({
        evaluation_period_seconds: [300, 600],
        polling_interval_seconds: [300, 600],
        scope:
          serviceType === 'objectstorage' || serviceType === 'blockstorage'
            ? ['entity', 'account', 'region']
            : ['entity'],
      }),
    });

    return HttpResponse.json(response, { status: 200 });
  }),
  http.get('*/monitor/services/:serviceType/dashboards', ({ params }) => {
    const response = {
      data: [] as Dashboard[],
    };

    if (params.serviceType === 'dbaas') {
      response.data.push(
        dashboardFactory.build({
          id: 1,
          label: 'DBaaS Dashboard',
          service_type: 'dbaas',
          widgets: [
            widgetFactory.build({
              label: 'CPU utilization',
              metric: 'system_cpu_utilization_percent',
              unit: '%',
              group_by: ['entity_id'],
              y_label: 'system_cpu_utilization_ratio',
              description:
                'Percentage of the available CPU capacity used by the Linode hosting the database.',
            }),
          ],
        })
      );
    }

    if (params.serviceType === 'inference') {
      response.data.push(
        dashboardFactory.build({
          id: 12,
          label: 'Serverless Inference',
          service_type: 'inference',
          widget_groups: [
            {
              name: 'Usage & Traffic',
              group_by_type: 'toggles',
              options: {
                toggles: [
                  {
                    dimension: 'model_id',
                    name: 'Model',
                    is_checked: true,
                  },
                  {
                    dimension: 'entity_id',
                    name: 'API Key',
                    is_checked: false,
                  },
                ],
              },
            },
            {
              name: 'Performance',
              group_by_type: 'toggles',
              options: {
                toggles: [
                  {
                    dimension: 'model_id',
                    name: 'Model',
                    is_checked: true,
                  },
                  {
                    dimension: 'entity_id',
                    name: 'API Key',
                    is_checked: false,
                  },
                ],
              },
            },
            {
              name: 'Cost',
              group_by_type: 'default',
            },
          ],
          widgets: [
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Total Tokens',
              color: 'default',
              size: 12,
              chart_type: 'kpi',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'sum',
              summary_level_aggregate_function: 'sum',
              widget_grouping: 'Usage & Traffic',
              widget_order: 1,
            },
            {
              metric: 'inference_requests_status_success_rps',
              unit: 'Count',
              label: 'Request Volume',
              color: 'default',
              size: 12,
              chart_type: 'kpi',
              y_label: 'inference_requests_status_success_rps',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 2,
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Cached Input Tokens',
              color: 'default',
              size: 12,
              chart_type: 'kpi',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 3,
            },
            {
              metric: 'inference_requests_status_error_total',
              unit: '%',
              label: 'Error Rate',
              color: 'default',
              size: 12,
              chart_type: 'kpi',
              y_label: 'inference_requests_status_error_total',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 4,
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Tokens',
              color: 'default',
              size: 6,
              chart_type: 'stacked-bar',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'sum',
              summary_level_aggregate_function: 'sum',
              widget_grouping: 'Usage & Traffic',
              widget_order: 5,
            },
            {
              metric: 'inference_requests_status_success_rps',
              unit: 'Count',
              label: 'Request Volume',
              color: 'default',
              size: 6,
              chart_type: 'stacked-bar',
              y_label: 'inference_requests_status_success_rps',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 6,
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Input Tokens',
              color: 'default',
              size: 6,
              chart_type: 'stacked-bar',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 7,
              filters: [
                {
                  dimension_label: 'token_type',
                  operator: 'in',
                  value: 'input',
                },
              ],
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Output Tokens',
              color: 'default',
              size: 6,
              chart_type: 'stacked-bar',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 8,
              filters: [
                {
                  dimension_label: 'token_type',
                  operator: 'in',
                  value: 'output',
                },
              ],
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Cached Input Tokens',
              color: 'default',
              size: 6,
              chart_type: 'stacked-bar',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 9,
            },
            {
              metric: 'inference_requests_status_error_total',
              unit: '%',
              label: 'Error Rate',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_requests_status_error_total',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 10,
            },
            {
              metric: 'inference_requests_status_success_rps',
              unit: 'Count/s',
              label: 'Request Throughput',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_requests_status_success_rps',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Usage & Traffic',
              widget_order: 11,
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Output Counts',
              color: 'default',
              size: 12,
              chart_type: 'kpi',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'sum',
              summary_level_aggregate_function: 'sum',
              widget_grouping: 'Usage & Traffic',
              widget_order: 12,
            },
            {
              metric: 'inference_tokens_ttft_ms_p50',
              unit: 'ms',
              label: 'Time To First Token(p50)',
              color: 'default',
              size: 6,
              chart_type: 'kpi',
              y_label: 'inference_tokens_ttft_ms_p50',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 13,
            },
            {
              metric: 'inference_tokens_ttft_ms_p95',
              unit: 'ms',
              label: 'Time To First Token(p95)',
              color: 'default',
              size: 6,
              chart_type: 'kpi',
              y_label: 'inference_tokens_ttft_ms_p95',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 14,
            },
            {
              metric: 'inference_tokens_ttft_ms_p99',
              unit: 'ms',
              label: 'Time To First Token(p99)',
              color: 'default',
              size: 6,
              chart_type: 'kpi',
              y_label: 'inference_tokens_ttft_ms_p99',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 15,
            },
            {
              metric: 'inference_tokens_tpot_ms_p50',
              unit: 'Count/s',
              label: 'Time To Processing Token(p50)',
              color: 'default',
              size: 6,
              chart_type: 'kpi',
              y_label: 'inference_tokens_tpot_ms_p50',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 16,
            },
            {
              metric: 'inference_tokens_tpot_ms_p95',
              unit: 'Count/s',
              label: 'Time To Processing Token(p95)',
              color: 'default',
              size: 6,
              chart_type: 'kpi',
              y_label: 'inference_tokens_tpot_ms_p95',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 17,
            },
            {
              metric: 'inference_tokens_ttft_ms_p50',
              unit: 'Count/s',
              label: 'Time To First Token(p50)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_ttft_ms_p50',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 18,
            },
            {
              metric: 'inference_tokens_ttft_ms_p95',
              unit: 'Count/s',
              label: 'Time To First Token(p95)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_ttft_ms_p95',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 19,
            },
            {
              metric: 'inference_tokens_ttft_ms_p99',
              unit: 'Count/s',
              label: 'Time To First Token(p99)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_ttft_ms_p99',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 20,
            },
            {
              metric: 'inference_tokens_tpot_ms_p50',
              unit: 'Count/s',
              label: 'Time To Processing Token(p50)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_tpot_ms_p50',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 21,
            },
            {
              metric: 'inference_tokens_tpot_ms_p95',
              unit: 'Count/s',
              label: 'Time To Processing Token(p95)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_tpot_ms_p95',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 22,
            },
            {
              metric: 'inference_tokens_tpot_ms_p99',
              unit: 'Count/s',
              label: 'Time To Processing Token(p99)',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'inference_tokens_tpot_ms_p99',
              aggregate_function: 'avg',
              summary_level_aggregate_function: 'avg',
              widget_grouping: 'Performance',
              widget_order: 23,
            },
            {
              metric: 'inference_tokens_usage',
              unit: 'Count',
              label: 'Inference Units Used',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'inference_tokens_usage',
              aggregate_function: 'sum',
              summary_level_aggregate_function: 'sum',
              widget_grouping: 'Inference Units',
              widget_order: 24,
            },
          ],
        })
      );
    }

    if (params.serviceType === 'linode') {
      response.data.push(
        dashboardFactory.build({
          id: 2,
          label: 'Linode Dashboard',
          service_type: 'linode',
          widget_groups: [
            {
              name: 'Usage & Traffic',
              group_by_type: 'toggles',
              options: {
                toggles: [
                  {
                    dimension: 'model_id',
                    name: 'Model',
                    is_checked: true,
                  },
                  {
                    dimension: 'entity_id',
                    name: 'API Key',
                    is_checked: false,
                  },
                ],
              },
            },
            {
              name: 'Network',
              group_by_type: 'default',
            },
          ],
          widgets: [
            {
              metric: 'vm_cpu_time_total',
              unit: '%',
              label: 'CPU Usage by Instance',
              color: 'default',
              size: 12,
              chart_type: 'area',
              y_label: 'vm_cpu_time_total',
              group_by: ['entity_id'],
              aggregate_function: 'avg',
            },
            {
              metric: 'vm_local_disk_iops_total',
              unit: 'IOPS',
              label: 'Local Disk I/O by Instance',
              color: 'default',
              size: 12,
              chart_type: 'area',
              y_label: 'vm_local_disk_iops_total',
              group_by: ['entity_id'],
              aggregate_function: 'avg',
            },
            {
              metric: 'vm_network_bytes_total',
              unit: 'Kbps',
              label: 'Network Traffic In by Instance',
              color: 'default',
              size: 12,
              chart_type: 'area',
              y_label: 'vm_network_bytes_total',
              group_by: ['entity_id'],
              aggregate_function: 'avg',
              filters: [
                {
                  dimension_label: 'pattern',
                  operator: 'in',
                  value: 'publicin',
                },
              ],
            },
          ],
        })
      );
    }

    if (params.serviceType === 'nodebalancer') {
      response.data.push(
        dashboardFactory.build({
          id: 3,
          label: 'Nodebalancer Dashboard',
          service_type: 'nodebalancer',
          widgets: [
            {
              metric: 'nb_ingress_traffic_rate',
              unit: 'Bps',
              label: 'Ingress Traffic Rate',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nb_ingress_traffic_rate',
              group_by: ['entity_id'],
              aggregate_function: 'sum',
            },
            {
              metric: 'nb_egress_traffic_rate',
              unit: 'Bps',
              label: 'Egress Traffic Rate',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nb_egress_traffic_rate',
              group_by: ['entity_id'],
              aggregate_function: 'sum',
            },
          ],
        })
      );
    }

    if (params.serviceType === 'firewall') {
      response.data.push(
        dashboardFactory.build({
          id: 4,
          label: 'Firewall Dashboard',
          service_type: 'firewall',
        })
      );
      response.data.push(
        dashboardFactory.build({
          id: 8,
          label: 'Firewall Nodebalancer Dashboard',
          service_type: 'firewall',
        })
      );
    }

    if (params.serviceType === 'objectstorage') {
      response.data.push(
        dashboardFactory.build({
          id: 6,
          label: 'Object Storage Dashboard',
          service_type: 'objectstorage',
          widgets: [
            {
              metric: 'obj_bucket_size',
              unit: 'Bytes',
              label: 'Content Stored',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_bucket_size',
              aggregate_function: 'sum',
            },
            {
              metric: 'obj_bucket_num_objects',
              unit: 'Count',
              label: 'Number Of Objects',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_bucket_num_objects',
              aggregate_function: 'sum',
            },
            {
              metric: 'obj_responses_num',
              unit: 'Count',
              label: 'Total Responses',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_responses_num',
              group_by: ['response_type'],
              aggregate_function: 'sum',
            },
          ],
        })
      );
      response.data.push(
        dashboardFactory.build({
          id: 10,
          label: 'Endpoint Dashboard',
          service_type: 'objectstorage',
          widgets: [
            {
              metric: 'obj_bucket_size',
              unit: 'Bytes',
              label: 'Content Stored',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_bucket_size',
              aggregate_function: 'sum',
            },
            {
              metric: 'obj_bucket_num_objects',
              unit: 'Count',
              label: 'Number Of Objects',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_bucket_num_objects',
              aggregate_function: 'sum',
            },
            {
              metric: 'obj_responses_num',
              unit: 'Count',
              label: 'Total Responses',
              color: 'default',
              size: 6,
              chart_type: 'line',
              y_label: 'obj_responses_num',
              group_by: ['response_type'],
              aggregate_function: 'sum',
            },
          ],
        })
      );
    }

    if (params.serviceType === 'blockstorage') {
      response.data.push(
        dashboardFactory.build({
          id: 7,
          label: 'Block Storage Dashboard',
          service_type: 'blockstorage',
        })
      );
    }

    if (params.serviceType === 'lke') {
      response.data.push(
        dashboardFactory.build({
          id: 9,
          label: 'LKE Enterprise Dashboard',
          service_type: 'lke',
        })
      );
    }

    if (params.serviceType === 'netloadbalancer') {
      response.data.push(
        dashboardFactory.build({
          id: 5,
          service_type: 'netloadbalancer',
          label: 'Network Load Balancer',
          widgets: [
            {
              metric: 'nlb_ingress_traffic',
              unit: 'Bps',
              label: 'Ingress Traffic Rate',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nlb_ingress_traffic',
              aggregate_function: 'sum',
              description:
                'Amount of incoming data processed by the Network Load Balancer.',
            },
            {
              metric: 'nlb_ingress_packets',
              unit: 'packets/s',
              label: 'Ingress Packets Rate',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nlb_ingress_packets',
              aggregate_function: 'sum',
              description:
                'Rate of inbound packets received by the Network Load Balancer.',
            },
            {
              metric: 'nlb_backend_ingress_traffic',
              unit: 'Bps',
              label: 'Ingress Traffic Rate Per backend',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nlb_backend_ingress_traffic',
              aggregate_function: 'sum',
              description:
                'Rate of incoming data processed by the Network Load Balancer per backend node.',
            },
            {
              metric: 'nlb_backend_ingress_packets',
              unit: 'packets/s',
              label: 'Ingress Packets Rate Per backend',
              color: 'default',
              size: 12,
              chart_type: 'line',
              y_label: 'nlb_backend_ingress_packets',
              aggregate_function: 'sum',
              description: '',
            },
          ],
        })
      );
    }

    if (params.serviceType === 'logs') {
      response.data.push(
        dashboardFactory.build({
          id: 11,
          service_type: 'logs',
          label: 'Log Delivery Status',
          widgets: [
            {
              metric: 'success_upload_count',
              unit: 'Count',
              label: 'Success Upload',
              color: 'default',
              size: 6,
              chart_type: 'area',
              y_label: 'success_upload_count',
              aggregate_function: 'sum',
            },
            {
              metric: 'error_upload_count',
              unit: 'Count',
              label: 'Error Upload',
              color: 'default',
              size: 6,
              chart_type: 'area',
              y_label: 'error_upload_count',
              aggregate_function: 'sum',
            },
            {
              metric: 'error_upload_rate',
              unit: '%',
              label: 'Error Rate',
              color: 'default',
              size: 12,
              chart_type: 'area',
              y_label: 'error_upload_rate',
              aggregate_function: 'avg',
            },
          ],
        })
      );
    }

    return HttpResponse.json(response);
  }),
  http.get(
    '*/monitor/services/:serviceType/metric-definitions',
    ({ params }) => {
      const response = {
        data: [
          {
            available_aggregate_functions: ['min', 'max', 'avg'],
            dimensions: [
              {
                dimension_label: 'cpu',
                label: 'CPU name',
                values: null,
              },
              {
                dimension_label: 'state',
                label: 'State of CPU',
                values: [
                  'user',
                  'system',
                  'idle',
                  'interrupt',
                  'nice',
                  'softirq',
                  'steal',
                  'wait',
                ],
              },
              {
                dimension_label: 'LINODE_ID',
                label: 'Linode ID',
                values: null,
              },
            ],
            label: 'CPU utilization',
            metric: 'system_cpu_utilization_percent',
            metric_type: 'gauge',
            scrape_interval: '2m',
            unit: 'percent',
          },
          {
            available_aggregate_functions: ['min', 'max', 'avg', 'sum'],
            dimensions: [
              {
                dimension_label: 'state',
                label: 'State of memory',
                values: [
                  'used',
                  'free',
                  'buffered',
                  'cached',
                  'slab_reclaimable',
                  'slab_unreclaimable',
                ],
              },
              {
                dimension_label: 'LINODE_ID',
                label: 'Linode ID',
                values: null,
              },
            ],
            label: 'Memory Usage',
            metric: 'system_memory_usage_by_resource',
            metric_type: 'gauge',
            scrape_interval: '30s',
            unit: 'Bps ',
          },
          {
            available_aggregate_functions: ['min', 'max', 'avg', 'sum'],
            dimensions: [
              {
                dimension_label: 'device',
                label: 'Device name',
                values: ['loop0', 'sda', 'sdb'],
              },
              {
                dimension_label: 'direction',
                label: 'Operation direction',
                values: ['read', 'write'],
              },
              {
                dimension_label: 'LINODE_ID',
                label: 'Linode ID',
                values: null,
              },
            ],
            label: 'Disk I/O',
            metric: 'system_disk_OPS_total',
            metric_type: 'counter',
            scrape_interval: '30s',
            unit: 'ops_per_second',
          },
          {
            label: 'Network Traffic',
            metric: 'vm_network_bytes_total',
            unit: 'Kbps',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['avg'],
            dimensions: [
              {
                label: 'Traffic Pattern',
                dimension_label: 'pattern',
                values: ['publicin', 'publicout', 'privatein', 'privateout'],
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['ipv4', 'ipv6'],
              },
              {
                label: 'Test Dimension',
                dimension_label: 'test',
                values: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'],
              },
            ],
          },
          {
            label: 'Network Transfer (Percent of Quota)',
            metric: 'vm_network_transfer_usage_pct',
            unit: 'percent',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['avg'],
            dimensions: [],
          },
        ],
      };

      const nodebalancerMetricsResponse = {
        data: [
          {
            label: 'Ingress Traffic Rate',
            metric: 'nb_ingress_traffic_rate',
            unit: 'bytes_per_second',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                label: 'Port',
                dimension_label: 'port',
                values: null,
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['TCP', 'UDP'],
              },
              {
                label: 'Configuration',
                dimension_label: 'config_id',
                values: null,
              },
            ],
          },
          {
            label: 'Egress Traffic Rate',
            metric: 'nb_egress_traffic_rate',
            unit: 'bytes_per_second',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                label: 'Port',
                dimension_label: 'port',
                values: null,
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['TCP', 'UDP'],
              },
              {
                label: 'Configuration',
                dimension_label: 'config_id',
                values: null,
              },
            ],
          },
          {
            label: 'Total Active Sessions',
            metric: 'nb_total_active_sessions',
            unit: 'count',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['max', 'min', 'avg', 'sum'],
            dimensions: [
              {
                label: 'Port',
                dimension_label: 'port',
                values: null,
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['TCP', 'UDP'],
              },
              {
                label: 'Configuration',
                dimension_label: 'config_id',
                values: null,
              },
            ],
          },
          {
            label: 'New Sessions',
            metric: 'nb_new_sessions_per_second',
            unit: 'sessions_per_second',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                label: 'Port',
                dimension_label: 'port',
                values: null,
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['TCP', 'UDP'],
              },
              {
                label: 'Configuration',
                dimension_label: 'config_id',
                values: null,
              },
            ],
          },
          {
            label: 'Total Active Backends',
            metric: 'nb_total_active_backends',
            unit: 'count',
            metric_type: 'gauge',
            scrape_interval: '300s',
            is_alertable: true,
            available_aggregate_functions: ['max', 'min', 'avg', 'sum'],
            dimensions: [
              {
                label: 'Port',
                dimension_label: 'port',
                values: null,
              },
              {
                label: 'Protocol',
                dimension_label: 'protocol',
                values: ['TCP', 'UDP'],
              },
              {
                label: 'Configuration',
                dimension_label: 'config_id',
                values: null,
              },
            ],
          },
        ],
      };
      const inferenceMetricDefinitionsResponse = {
        data: [
          {
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
              {
                dimension_label: 'token_type',
                label: 'Token Type',
                values: ['input', 'output', 'cached', 'reasoning'],
              },
            ],
            is_alertable: true,
            label: 'Token Usage',
            metric: 'inference_tokens_total',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'count',
          },
          {
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Input Tokens',
            metric: 'inference_tokens_input_total',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'count',
          },
          {
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Output Tokens',
            metric: 'inference_tokens_output_total',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'count',
          },
          {
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Cached Input Tokens',
            metric: 'inference_tokens_cached_input_total',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'count',
          },
          {
            available_aggregate_functions: ['sum'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
              {
                dimension_label: 'outcome',
                label: 'Outcome',
                values: ['success', 'error', 'throttled'],
              },
            ],
            is_alertable: true,
            label: 'Request Volume',
            metric: 'inference_requests_successful_total',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'count',
          },
          {
            available_aggregate_functions: ['avg'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Time to First Token (TTFT) p95',
            metric: 'inference_tokens_ttft_ms_p95',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'ms',
          },
          {
            available_aggregate_functions: ['avg'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Time per Output Token (TPOT) p95',
            metric: 'inference_tokens_tpot_ms_p95',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'ms',
          },
          {
            available_aggregate_functions: ['avg'],
            dimensions: [
              {
                dimension_label: 'model_id',
                label: 'Model Name',
                values: [],
              },
            ],
            is_alertable: true,
            label: 'Request Latency p95',
            metric: 'inference_request_latency_ms_p95',
            metric_type: 'gauge',
            scrape_interval: '300s',
            unit: 'ms',
          },
        ],
      };
      if (params.serviceType === 'firewall') {
        return HttpResponse.json({ data: firewallMetricDefinitionsResponse });
      }
      if (params.serviceType === 'nodebalancer') {
        return HttpResponse.json(nodebalancerMetricsResponse);
      }
      if (params.serviceType === 'inference') {
        return HttpResponse.json(inferenceMetricDefinitionsResponse);
      }
      if (params.serviceType === 'objectstorage') {
        return HttpResponse.json({ data: objectStorageMetricRules });
      }
      if (params.serviceType === 'blockstorage') {
        return HttpResponse.json({ data: blockStorageMetricRules });
      }
      if (params.serviceType === 'netloadbalancer') {
        return HttpResponse.json({ data: networkLoadBalancerMetricCriteria });
      }
      if (params.serviceType === 'logs') {
        return HttpResponse.json({ data: logsMetricCriteria });
      }

      if (params.serviceType === 'inference') {
        return HttpResponse.json({ data: inferenceMetricCriteria });
      }
      return HttpResponse.json(response);
    }
  ),
  http.post('*/monitor/services/:serviceType/token', () => {
    const response = {
      token: 'eyJhbGciOiAiZGlyIiwgImVuYyI6ICJBMTI4Q0JDLUhTMjU2IiwgImtpZCI6ID',
    };
    return HttpResponse.json(response);
  }),

  http.get('*/inference/api-keys', () => {
    const response = [
      {
        id: 3211,
        key: '[REDACTED]',
        key_prefix: 'sk_pg_9f5vme',
        key_type: 'playground',
        label: 'playground-devcloud',
        description: '',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['qwen3-4b'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'expired',
        created: '2026-08-31T14:31:45Z',
        updated: '2026-08-31T14:46:23Z',
        expiry: '2026-08-31T14:46:45Z',
        last_used: '2026-08-31T14:46:23Z',
      },
      {
        id: 2442,
        key: '[REDACTED]',
        key_prefix: 'sk_aka_lfkXSl',
        key_type: 'user',
        label: 'superapikey',
        description: 'test label',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['*'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'revoked',
        created: '2026-08-19T14:04:27Z',
        updated: '2026-08-19T14:06:26Z',
        expiry: '2026-11-19T14:04:26Z',
        last_used: null,
      },
      {
        id: 2441,
        key: '[REDACTED]',
        key_prefix: 'sk_aka_IXobr1',
        key_type: 'user',
        label: 'apikeyaug19',
        description: 'apikeyaug19',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['*'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'active',
        created: '2026-08-19T13:51:50Z',
        updated: '2026-08-19T13:51:50Z',
        expiry: '2027-02-19T13:51:49Z',
        last_used: null,
      },
      {
        id: 1215,
        key: '[REDACTED]',
        key_prefix: 'sk_aka_ZUPC2F',
        key_type: 'user',
        label: 'test_apikey',
        description: 'kk test',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['*'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'active',
        created: '2026-08-06T12:29:40Z',
        updated: '2026-08-06T12:29:40Z',
        expiry: '2027-02-06T12:29:39Z',
        last_used: null,
      },
      {
        id: 942,
        key: '[REDACTED]',
        key_prefix: 'sk_pg_aVggux',
        key_type: 'playground',
        label: 'playground-shkaruna-aclp-528ca696',
        description: '',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['*'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'revoked',
        created: '2026-08-04T02:55:58Z',
        updated: '2026-08-21T04:40:35Z',
        expiry: '2026-08-04T03:10:58Z',
        last_used: '2026-08-04T03:10:44Z',
      },
      {
        // Manual-test-only key for ACLP Metrics model → API key filtering.
        // Only this key (plus '*' wildcard keys) allows 'aclp-test-new-model-1'.
        id: 5001,
        key: '[REDACTED]',
        key_prefix: 'sk-aka-manual01',
        key_type: 'user',
        label: 'Manual Test New Model Key',
        description: 'Manual-test key: new model plus two existing models',
        scopes: ['*'],
        rate_limit: {
          requests_per_minute: -1,
          tokens_per_day: -1,
        },
        allowed_models: ['aclp-test-new-model-1', 'qwen3-8b', 'qwen3-4b'],
        allowed_ips: ['0.0.0.0/0'],
        status: 'active',
        created: '2026-10-08T00:00:00Z',
        updated: '2026-10-08T00:00:00Z',
        expiry: '2027-10-08T00:00:00Z',
        last_used: null,
      },
    ];

    return HttpResponse.json(makeResourcePage(response));
  }),

  http.get('*/inference/models', () => {
    const response = [
      {
        id: 'gemma-4-26b-a4b-it',
        label: 'Gemma 4 26B A4B IT',
        provider: {
          id: 'google',
          name: 'Google',
        },
        description:
          "Google's Gemma 4 26B parameter instruction-tuned model with extended context window support up to 262K tokens.",
        type: 'text-generation',
        use_cases: ['chatbots', 'content-generation', 'long-context'],
        modalities: {
          input: ['text'],
          output: ['text'],
        },
        capabilities: ['chat', 'completion'],
        parameters: {
          parameter_count_billions: 26,
          context_window: 262144,
          max_output_tokens: 8192,
        },
        playground_available: true,
        regions: ['us-ord', 'us-sea', 'eu-mil'],
        lifecycle_status: 'active',
        tags: ['instruction-tuned', 'long-context'],
      },
      {
        id: 'qwen3-4b',
        label: 'Qwen3 4B Instruct',
        provider: {
          id: 'qwen',
          name: 'Qwen',
        },
        description:
          'Qwen3 4B parameter instruction-tuned model for efficient chat and content generation.',
        type: 'text-generation',
        use_cases: ['chatbots', 'content-generation'],
        modalities: {
          input: ['text'],
          output: ['text'],
        },
        capabilities: ['chat', 'completion'],
        parameters: {
          parameter_count_billions: 4,
          context_window: 32768,
          max_output_tokens: 4096,
        },
        playground_available: true,
        regions: ['us-ord', 'us-sea', 'eu-mil', 'eu-mad'],
        lifecycle_status: 'active',
        tags: ['efficient', 'instruction-tuned'],
      },
      {
        id: 'qwen3-8b',
        label: 'Qwen3 8B',
        provider: {
          id: 'qwen',
          name: 'Qwen',
        },
        description:
          'Qwen3 8B parameter model optimized for general-purpose text generation and chat applications.',
        type: 'text-generation',
        use_cases: ['chatbots', 'code-assistance', 'summarization'],
        modalities: {
          input: ['text'],
          output: ['text'],
        },
        capabilities: ['chat', 'completion'],
        parameters: {
          parameter_count_billions: 8,
          context_window: 32768,
          max_output_tokens: 4096,
        },
        playground_available: true,
        regions: ['us-ord', 'us-sea', 'eu-mil'],
        lifecycle_status: 'active',
        tags: ['general-purpose'],
      },
      {
        // Manual-test-only model for ACLP Metrics model → API key filtering.
        // Only 'Manual Test New Model Key' (plus '*' wildcard keys) allows it.
        id: 'aclp-test-new-model-1',
        label: 'ACLP Test New Model 1',
        provider: {
          id: 'qwen',
          name: 'Qwen',
        },
        description:
          'Manual-test-only model for verifying API key filtering by model.',
        type: 'text-generation',
        use_cases: ['chatbots', 'content-generation'],
        modalities: {
          input: ['text'],
          output: ['text'],
        },
        capabilities: ['chat', 'completion'],
        parameters: {
          parameter_count_billions: 8,
          context_window: 32768,
          max_output_tokens: 4096,
        },
        playground_available: true,
        regions: ['us-ord', 'us-sea'],
        lifecycle_status: 'active',
        tags: ['manual-test'],
      },
      {
        id: 'qwen3-embedding-4b',
        label: 'Qwen3 Embedding 4B',
        provider: {
          id: 'qwen',
          name: 'Qwen',
        },
        description:
          'Qwen3 4B parameter embedding model for text vectorization and semantic search.',
        type: 'text-embedding',
        use_cases: ['rag', 'semantic-search'],
        modalities: {
          input: ['text'],
          output: ['embedding'],
        },
        capabilities: ['embedding'],
        parameters: {
          parameter_count_billions: 4,
          context_window: 8192,
          max_output_tokens: null,
        },
        playground_available: false,
        regions: ['us-ord', 'us-sea'],
        lifecycle_status: 'active',
        tags: ['embedding', 'rag'],
      },
    ];
    return HttpResponse.json(makeResourcePage(response));
  }),

  http.get('*/monitor/dashboards/:id', ({ params }) => {
    let serviceType: string;
    let dashboardLabel: string;
    let widgets;
    let widgetGroups: WidgetGroup[] = [];

    const id = params.id;

    if (id === '12') {
      serviceType = 'inference';
      dashboardLabel = 'Serverless Inference';
      widgetGroups = [
        {
          name: 'Usage & Traffic',
          group_by_type: 'toggles',
          options: {
            toggles: [
              {
                dimension: 'model_id',
                name: 'Model',
                is_checked: true,
              },
              {
                dimension: 'entity_id',
                name: 'API Key',
                is_checked: false,
              },
            ],
          },
        },
        {
          name: 'Performance',
          group_by_type: 'toggles',
          options: {
            toggles: [
              {
                dimension: 'model_id',
                name: 'Model',
                is_checked: true,
              },
              {
                dimension: 'entity_id',
                name: 'API Key',
                is_checked: false,
              },
            ],
          },
        },
        {
          name: 'Cost',
          group_by_type: 'default',
        },
      ];
      widgets = [
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Total Tokens',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'sum',
          summary_level_aggregate_function: 'sum',
          widget_grouping: 'Usage & Traffic',
          widget_order: 1,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_requests_status_success_rps',
          unit: 'Count',
          label: 'Request Volume',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'inference_requests_status_success_rps',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 2,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Cached Input Tokens',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 3,
        },
        {
          metric: 'inference_requests_status_error_total',
          unit: '%',
          label: 'Error Rate',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'inference_requests_status_error_total',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 4,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Tokens',
          color: 'default',
          size: 6,
          chart_type: 'pie',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'sum',
          summary_level_aggregate_function: 'sum',
          widget_grouping: 'Usage & Traffic',
          widget_order: 5,
          legacy_legend: false,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_requests_status_success_rps',
          unit: 'Count',
          label: 'Request Volume',
          color: 'default',
          size: 6,
          chart_type: 'donut',
          y_label: 'inference_requests_status_success_rps',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 6,
          legacy_legend: false,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Input Tokens',
          color: 'default',
          size: 6,
          chart_type: 'stacked-bar',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 7,
          legacy_legend: false,
          filters: [
            {
              label: 'Token Type',
              dimension_label: 'token_type',
              operator: 'in',
              value: 'input',
            },
          ],
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Output Tokens',
          color: 'default',
          size: 6,
          chart_type: 'stacked-bar',
          group_by: ['token_type', 'status_code'],
          y_label: 'inference_tokens_usage',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 8,
          legacy_legend: false,
          filters: [
            {
              label: 'Token Type',
              dimension_label: 'token_type',
              operator: 'in',
              value: 'output',
            },
          ],
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Cached Input Tokens',
          color: 'default',
          size: 6,
          chart_type: 'stacked-bar',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 9,
          legacy_legend: false,
          topN: 5,
        },
        {
          metric: 'inference_requests_status_error_total',
          unit: '%',
          label: 'Error Rate',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_requests_status_error_total',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 10,
          legacy_legend: false,
        },
        {
          metric: 'inference_requests_status_success_rps',
          unit: 'Count/s',
          label: 'Request Throughput',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_requests_status_success_rps',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
          widget_order: 11,
          legacy_legend: false,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Output Counts',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'sum',
          summary_level_aggregate_function: 'sum',
          widget_grouping: 'Usage & Traffic',
          widget_order: 12,
        },
        {
          metric: 'inference_tokens_ttft_ms_p50',
          unit: 'ms',
          label: 'Time To First Token(p50)',
          color: 'default',
          size: 6,
          chart_type: 'kpi',
          y_label: 'inference_tokens_ttft_ms_p50',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 13,
        },
        {
          metric: 'inference_tokens_ttft_ms_p95',
          unit: 'ms',
          label: 'Time To First Token(p95)',
          color: 'default',
          size: 6,
          chart_type: 'kpi',
          y_label: 'inference_tokens_ttft_ms_p95',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 14,
        },
        {
          metric: 'inference_tokens_ttft_ms_p99',
          unit: 'ms',
          label: 'Time To First Token(p99)',
          color: 'default',
          size: 6,
          chart_type: 'kpi',
          y_label: 'inference_tokens_ttft_ms_p99',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 15,
        },
        {
          metric: 'inference_tokens_ttft_ms_p50',
          unit: 'Count/s',
          label: 'Time To First Token(p50)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_ttft_ms_p50',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 18,
        },
        {
          metric: 'inference_tokens_ttft_ms_p95',
          unit: 'Count/s',
          label: 'Time To First Token(p95)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_ttft_ms_p95',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 19,
        },
        {
          metric: 'inference_tokens_ttft_ms_p99',
          unit: 'Count/s',
          label: 'Time To First Token(p99)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_ttft_ms_p99',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 20,
          topN: 5,
        },
        {
          metric: 'inference_tokens_tpot_ms_p50',
          unit: 'Count/s',
          label: 'Time To Processing Token(p50)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_tpot_ms_p50',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 21,
          topN: 5,
          include_others: false,
        },
        {
          metric: 'inference_tokens_tpot_ms_p95',
          unit: 'Count/s',
          label: 'Time To Processing Token(p95)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_tpot_ms_p95',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 22,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_tpot_ms_p99',
          unit: 'Count/s',
          label: 'Time To Processing Token(p99)',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'inference_tokens_tpot_ms_p99',
          aggregate_function: 'avg',
          summary_level_aggregate_function: 'avg',
          widget_grouping: 'Performance',
          widget_order: 23,
          topN: 5,
          include_others: true,
        },
        {
          metric: 'inference_tokens_usage',
          unit: 'Count',
          label: 'Inference Units Used',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'inference_tokens_usage',
          aggregate_function: 'sum',
          summary_level_aggregate_function: 'sum',
          widget_grouping: 'Inference Units',
          widget_order: 24,
        },
      ];
    } else if (id === '1') {
      serviceType = 'dbaas';
      dashboardLabel = 'DBaaS Service I/O Statistics';
      widgets = [
        {
          metric: 'cpu_usage',
          unit: '%',
          label: 'CPU Usage',
          color: 'default',
          size: 12,
          chart_type: 'area',
          y_label: 'cpu_usage',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          description:
            'Percentage of the available CPU capacity used by the Linode hosting the database.',
        },
        {
          metric: 'memory_usage',
          unit: '%',
          label: 'Memory Usage',
          color: 'default',
          size: 6,
          chart_type: 'area',
          y_label: 'memory_usage',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          // intentionally add empty lines to the string to test/view the trimming behaviour.
          description: `Number of available entries in the firewall’s connection table recorded each minute, showing how many more TCP, UDP, ICMP, and IPencap flows can be tracked.


Number of available entries in the firewall’s connection table recorded each minute, showing how many more traffic flows can be tracked.`,
        },
      ];
    } else if (id === '3') {
      serviceType = 'nodebalancer';
      dashboardLabel = 'NodeBalancer Service I/O Statistics';
      widgets = [
        {
          metric: 'nb_ingress_traffic_rate',
          unit: 'Bps',
          label: 'Ingress Traffic Rate',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nb_ingress_traffic_rate',
          group_by: ['entity_id'],
          aggregate_function: 'sum',
        },
        {
          metric: 'nb_egress_traffic_rate',
          unit: 'Bps',
          label: 'Egress Traffic Rate',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nb_egress_traffic_rate',
          group_by: ['entity_id'],
          aggregate_function: 'sum',
        },
      ];
    } else if (id === '4') {
      serviceType = 'firewall';
      dashboardLabel = 'Firewall Service I/O Statistics';
      widgets = [
        {
          metric: 'fw_active_connections',
          unit: 'Count',
          label: 'Current Connections',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'fw_active_connections',
          group_by: ['entity_id', 'linode_id', 'interface_id'],
          aggregate_function: 'avg',
        },
        {
          metric: 'fw_available_connections',
          unit: 'Count',
          label: 'Available Connections',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'fw_available_connections',
          group_by: ['entity_id', 'linode_id', 'interface_id'],
          aggregate_function: 'avg',
        },
      ];
    } else if (id === '6') {
      serviceType = 'objectstorage';
      dashboardLabel = 'Object Storage Service I/O Statistics';
      widgets = [
        {
          metric: 'obj_bucket_size',
          unit: 'Bytes',
          label: 'Content Stored',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_bucket_size',
          aggregate_function: 'sum',
        },
        {
          metric: 'obj_bucket_num_objects',
          unit: 'Count',
          label: 'Number of Objects',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_bucket_num_objects',
          aggregate_function: 'sum',
        },
        {
          metric: 'obj_responses_num',
          unit: 'Count',
          label: 'Total Responses',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_responses_num',
          group_by: ['response_type'],
          aggregate_function: 'sum',
        },
      ];
    } else if (id === '7') {
      serviceType = 'blockstorage';
      dashboardLabel = 'Block Storage Dashboard';
    } else if (id === '8') {
      serviceType = 'firewall';
      dashboardLabel = 'Firewall Nodebalancer Dashboard';
      widgets = [
        {
          metric: 'nb_ingress_bytes_accepted',
          unit: 'Count',
          label: 'Current Connections',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nb_ingress_bytes_accepted',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
        },
        {
          metric: 'nb_ingress_bytes_dropped',
          unit: 'Count',
          label: 'Available Connections',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nb_ingress_bytes_dropped',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
        },
      ];
    } else if (id === '9') {
      serviceType = 'lke';
      dashboardLabel = 'Kubernetes Enterprise Dashboard';
    } else if (id === '10') {
      serviceType = 'objectstorage';
      dashboardLabel = 'Endpoint Dashboard';
      widgets = [
        {
          metric: 'obj_bucket_size',
          unit: 'Bytes',
          label: 'Content Stored',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_bucket_size',
          aggregate_function: 'sum',
        },
        {
          metric: 'obj_bucket_num_objects',
          unit: 'Count',
          label: 'Number Of Objects',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_bucket_num_objects',
          aggregate_function: 'sum',
        },
        {
          metric: 'obj_responses_num',
          unit: 'Count',
          label: 'Total Responses',
          color: 'default',
          size: 6,
          chart_type: 'line',
          y_label: 'obj_responses_num',
          group_by: ['response_type'],
          aggregate_function: 'sum',
        },
      ];
    } else if (id === '5') {
      widgets = [
        {
          metric: 'nlb_ingress_traffic',
          unit: 'Bps',
          label: 'Ingress Traffic Rate',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nlb_ingress_traffic',
          aggregate_function: 'sum',
          description:
            'Amount of incoming data processed by the Network Load Balancer.',
        },
        {
          metric: 'nlb_ingress_packets',
          unit: 'packets/s',
          label: 'Ingress Packets Rate',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nlb_ingress_packets',
          aggregate_function: 'sum',
          description:
            'Rate of inbound packets received by the Network Load Balancer.',
        },
        {
          metric: 'nlb_backend_ingress_traffic',
          unit: 'Bps',
          label: 'Ingress Traffic Rate Per backend',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nlb_backend_ingress_traffic',
          aggregate_function: 'sum',
          description:
            'Rate of incoming data processed by the Network Load Balancer per backend node.',
        },
        {
          metric: 'nlb_backend_ingress_packets',
          unit: 'packets/s',
          label: 'Ingress Packets Rate Per backend',
          color: 'default',
          size: 12,
          chart_type: 'line',
          y_label: 'nlb_backend_ingress_packets',
          aggregate_function: 'sum',
          description: '',
        },
      ];
      serviceType = 'netloadbalancer';
      dashboardLabel = 'Network Load Balancer';
    } else if (id === '11') {
      serviceType = 'logs';
      dashboardLabel = 'Log Delivery Status';
      widgets = [
        {
          metric: 'success_upload_count',
          unit: 'Count',
          label: 'Success Upload',
          color: 'default',
          size: 6,
          chart_type: 'area',
          y_label: 'success_upload_count',
          aggregate_function: 'sum',
        },
        {
          metric: 'error_upload_count',
          unit: 'Count',
          label: 'Error Upload',
          color: 'default',
          size: 6,
          chart_type: 'area',
          y_label: 'error_upload_count',
          aggregate_function: 'sum',
        },
        {
          metric: 'error_upload_rate',
          unit: '%',
          label: 'Error Rate',
          color: 'default',
          size: 12,
          chart_type: 'area',
          y_label: 'error_upload_rate',
          aggregate_function: 'avg',
        },
      ];
    } else {
      serviceType = 'linode';
      dashboardLabel = 'Linode Service I/O Statistics';
      widgetGroups = [
        {
          name: 'Usage & Traffic',
          group_by_type: 'toggles',
          options: {
            toggles: [
              {
                dimension: 'model_id',
                name: 'Model',
                is_checked: true,
              },
              {
                dimension: 'entity_id',
                name: 'API Key',
                is_checked: false,
              },
            ],
          },
        },
        {
          name: 'Network',
          group_by_type: 'default',
        },
      ];
      widgets = [
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
        },
        {
          metric: 'vm_local_disk_iops_total',
          unit: 'IOPS',
          label: 'Local Disk I/O by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_local_disk_iops_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'stacked-bar',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_cpu_time_total',
          unit: '%',
          label: 'CPU Usage by Instance',
          color: 'default',
          size: 12,
          chart_type: 'kpi',
          y_label: 'vm_cpu_time_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_local_disk_iops_total',
          unit: 'IOPS',
          label: 'Local Disk I/O by Instance',
          color: 'default',
          size: 12,
          chart_type: 'area',
          y_label: 'vm_local_disk_iops_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Usage & Traffic',
        },
        {
          metric: 'vm_network_bytes_total',
          unit: 'Kbps',
          label: 'Network Traffic In by Instance',
          color: 'default',
          size: 12,
          chart_type: 'stacked-bar',
          y_label: 'vm_network_bytes_total',
          group_by: ['entity_id'],
          aggregate_function: 'avg',
          widget_grouping: 'Performance',
          filters: [
            {
              dimension_label: 'pattern',
              operator: 'in',
              value: 'publicin',
            },
          ],
        },
      ];
    }

    const response = {
      created: '2024-04-29T17:09:29',
      id: Number(params.id),
      label: dashboardLabel,
      service_type: serviceType,
      type: 'standard',
      updated: null,
      widget_groups: widgetGroups,
      group_by: ['something'],
      widgets: widgets || [
        {
          aggregate_function: 'avg',
          chart_type: 'stacked-bar',
          color: 'default',
          label: 'CPU utilization',
          metric: 'system_cpu_utilization_percent',
          size: 12,
          unit: '%',
          group_by: ['entity_id'],
          y_label: 'system_cpu_utilization_ratio',
          filters: dimensionFilterFactory.buildList(5, {
            operator: pickRandom(['endswith', 'eq', 'neq', 'startswith']),
          }),
        },
        {
          aggregate_function: 'avg',
          chart_type: 'area',
          color: 'default',
          label: 'Memory Usage',
          metric: 'system_memory_usage_by_resource',
          size: 12,
          unit: 'Bps',
          group_by: ['entity_id'],
          y_label: 'system_memory_usage_bytes',
        },
        {
          aggregate_function: 'avg',
          chart_type: 'area',
          color: 'default',
          label: 'Network Traffic In By The Instance',
          metric: 'system_network_io_by_resource',
          size: 6,
          unit: 'Bytes',
          y_label: 'system_network_io_bytes_total',
          filters: dimensionFilterFactory.buildList(3, {
            operator: pickRandom(['endswith', 'eq', 'neq', 'startswith', 'in']),
          }),
          group_by: ['entity_id'],
        },
        {
          aggregate_function: 'avg',
          chart_type: 'bar',
          color: 'default',
          label: 'Disk I/O',
          metric: 'system_disk_OPS_total',
          size: 6,
          unit: 'OPS',
          group_by: ['entity_id'],
          y_label: 'system_disk_operations_total',
        },
      ],
    };
    return HttpResponse.json(response);
  }),
  http.post('*/monitor/services/:serviceType/metrics', () => {
    const response = {
      data: {
        result: [
          {
            metric: {
              entity_id: '190702',
              metric_name: 'avg_cpu_usage',
              node_id: 'primary-25',
            },
            values: [
              [1788274980, '5100.538847117805738'],
              [1788275040, '6100.12876254180019'],
              [1788275100, '6100.200770906649445'],
              [1788275160, '5100.436600869857555'],
              [1788275220, '5100.446331464902722'],
              [1788275280, '5100.524399430833856'],
              [1788275340, '5100.819397993309387'],
              [1788275400, '5100.749623934475939'],
              [1788275460, '5100.126704022752288'],
              [1788275520, '5100.005849908063722'],
              [1788275580, '5100.100334448164974'],
              [1788275640, '6100.136972538528102'],
              [1788275700, '6100.30751212982404'],
              [1788275760, '5100.536968885920397'],
              [1788275820, '5100.440241044535316'],
              [1788275880, '5100.553699682624751'],
              // [1788275940, '6.145111463623802'],
              // [1788276000, '6.099195710450516'],
              // [1788276060, '5.751065786181825'],
              // [1788276120, '5.706157965204002'],
              // [1788276180, '5.5206500795877895'],
              // [1788276240, '6.144457448590446'],
              // [1788276300, '6.1736657185822725'],
              // [1788276360, '5.69922169218306'],
              // [1788276420, '5.601538332909802'],
              // [1788276480, '5.525831800718397'],
              // [1788276540, '6.356251570218779'],
              // [1788276600, '6.375136131344715'],
              // [1788276660, '5.398393036506698'],
              // [1788276720, '5.120280654859423'],
              // [1788276780, '5.103148751357874'],
              // [1788276840, '5.91780363271624'],
              // [1788276900, '6.225420466908006'],
              // [1788276960, '5.586685623480634'],
              // [1788277020, '5.41966828613888'],
              // [1788277080, '5.605756358773432'],
              // [1788277140, '6.11510791367051'],
              // [1788277200, '6.027122049206633'],
              // [1788277260, '5.669672678682699'],
              // [1788277320, '5.37463373798334'],
              // [1788277380, '5.270643353131728'],
              // [1788277440, '5.903010033436326'],
              // [1788277500, '5.891719745226819'],
              // [1788277560, '5.231438854939284'],
              // [1788277620, '5.628031443379412'],
              // [1788277680, '5.7599063701714295'],
              // [1788277740, '5.73701842547113'],
              // [1788277800, '5.8611739094199535'],
              // [1788277860, '5.708086455816177'],
              // [1788277920, '5.679631953139325'],
              // [1788277980, '5.691329092726268'],
              // [1788278040, '6.291252402037098'],
              // [1788278100, '6.176765985935178'],
              // [1788278160, '5.5759906370313805'],
              // [1788278220, '5.338018741629095'],
              // [1788278280, '5.42713567839015'],
              // [1788278340, '6.079892806306478'],
              // [1788278400, '6.364626078214152'],
              // [1788278460, '5.853821709306934'],
              // [1788278520, '5.534191606759306'],
              // [1788278580, '5.437695399743703'],
            ],
          },
          {
            metric: {
              entity_id: '191323',
              metric_name: 'avg_cpu_usage',
              node_id: 'primary-8',
            },
            values: [
              [1788274980, '2200.5486755243621206'],
              [1788275040, '2200.681848515183268'],
              [1788275100, '2200.4184453448035517'],
              [1788275160, '2200.376370178227042'],
              [1788275220, '2200.3683221252289868'],
              [1788275280, '2200.5937682733276377'],
              [1788275340, '2200.6358661598150634'],
              [1788275400, '2200.414772727273726'],
              [1788275460, '2200.410292827609284'],
              [1788275520, '2200.385029865081874'],
              [1788275580, '2200.5730994152036977'],
              [1788275640, '2200.602121794338783'],
              [1788275700, '2200.505533052152209'],
              [1788275760, '2200.463979954062985'],
              [1788275820, '2200.3730937956959717'],
              [1788275880, '2200.644552139039667'],
              // [1788275940, '2.682040355938042'],
              // [1788276000, '2.478164570182522'],
              // [1788276060, '2.4366797626041796'],
              // [1788276120, '2.4066182000553717'],
              // [1788276180, '2.694123052500269'],
              // [1788276240, '2.7239304812771143'],
              // [1788276300, '2.498015790130689'],
              // [1788276360, '2.4226222797695462'],
              // [1788276420, '2.352105614979828'],
              // [1788276480, '2.3727963906794503'],
              // [1788276540, '2.677750856377922'],
              // [1788276600, '2.7738324003690087'],
              // [1788276660, '2.5104427735991353'],
              // [1788276720, '2.423027112842233'],
              // [1788276780, '2.38920680004867'],
              // [1788276840, '2.669061442705044'],
              // [1788276900, '2.7861319966552416'],
              // [1788276960, '2.5099185633770187'],
              // [1788277020, '2.3811513075484005'],
              // [1788277080, '2.381151307543774'],
              // [1788277140, '2.6774153126403544'],
              // [1788277200, '2.743902439023545'],
              // [1788277260, '2.5183762111585515'],
              // [1788277320, '2.4017376049477583'],
              // [1788277380, '2.3639477091469008'],
              // [1788277440, '2.71117052385081'],
              // [1788277500, '2.7200935946140983'],
              // [1788277560, '2.398362094179506'],
              // [1788277620, '2.3773711038670458'],
              // [1788277680, '2.3646390374357633'],
              // [1788277740, '2.635756056808601'],
              // [1788277800, '2.647955561120802'],
              // [1788277860, '2.4392281346612275'],
              // [1788277920, '2.4520656669033296'],
              // [1788277980, '2.3686189322388063'],
              // [1788278040, '2.718957524119819'],
              // [1788278100, '2.785666555300759'],
              // [1788278160, '2.4647004762317004'],
              // [1788278220, '2.4187484334577407'],
              // [1788278280, '2.4142684098435563'],
              // [1788278340, '2.6821524064138855'],
              // [1788278400, '2.74481951871363'],
              // [1788278460, '2.447990642488299'],
              // [1788278520, '2.38105184008905'],
              // [1788278580, '2.409688870330919'],
            ],
          },
          {
            metric: {
              entity_id: '237823',
              metric_name: 'avg_cpu_usage',
              node_id: 'primary-7',
            },
            values: [
              [1788274980, '2300.49080575058836'],
              [1788275040, '2300.5568181818196374'],
              [1788275100, '2300.473882156287952'],
              [1788275160, '2300.9832038104772036'],
              [1788275220, '2300.439635725628472'],
              [1788275280, '2300.48997326203143'],
              [1788275340, '2300.5563909774349067'],
              [1788275400, '2300.4651123924110196'],
              [1788275460, '2300.0323281263051425'],
              [1788275520, '2300.473675413675652'],
              [1788275580, '2300.456961390607376'],
              [1788275640, '2300.464906417114388'],
              [1788275700, '2300.4481951871628618'],
              [1788275760, '2300.5823165636035563'],
              [1788275820, '2300.9242209039859084'],
              [1788275880, '2300.7819548872307465'],
              // [1788275940, '2.573959552058077'],
              // [1788276000, '2.414369256477182'],
              // [1788276060, '2.5827482447348706'],
              // [1788276120, '3.041189740172056'],
              // [1788276180, '2.3731929472686355'],
              // [1788276240, '2.607169716713882'],
              // [1788276300, '2.4316871396384165'],
              // [1788276360, '2.4985376451826324'],
              // [1788276420, '3.0075187970093213'],
              // [1788276480, '2.406618200037888'],
              // [1788276540, '2.5972941373031495'],
              // [1788276600, '2.3731929472795397'],
              // [1788276660, '2.480581307924109'],
              // [1788276720, '2.9996657754049223'],
              // [1788276780, '2.447377213508454'],
              // [1788276840, '2.599030586652173'],
              // [1788276900, '2.4066182000561533'],
              // [1788276960, '2.4563455593602463'],
              // [1788277020, '3.0568779754457833'],
              // [1788277080, '2.4066182000485505'],
              // [1788277140, '2.5480367585657606'],
              // [1788277200, '2.414570975012154'],
              // [1788277260, '2.5653881507586016'],
              // [1788277320, '2.991060238935942'],
              // [1788277380, '2.4814103099811806'],
              // [1788277440, '2.5735294117580167'],
              // [1788277500, '2.481825018800272'],
              // [1788277560, '2.5236065847801266'],
              // [1788277620, '3.016629063262195'],
              // [1788277680, '2.3646390374265067'],
              // [1788277740, '2.6230055968591546'],
              // [1788277800, '2.472848788645147'],
              // [1788277860, '2.539470386756919'],
              // [1788277920, '3.008775595496054'],
              // [1788277980, '2.5064750605740396'],
              // [1788278040, '2.540319211152789'],
              // [1788278100, '2.390105298350805'],
              // [1788278160, '2.498328877007656'],
              // [1788278220, '2.973605078507657'],
              // [1788278280, '2.4730553930999943'],
              // [1788278340, '2.540106951880966'],
              // [1788278400, '2.438617003505851'],
              // [1788278460, '2.548888517469635'],
              // [1788278520, '2.9753447555417507'],
              // [1788278580, '2.4818250187954787'],
            ],
          },
          {
            metric: {
              entity_id: '242512',
              metric_name: 'avg_cpu_usage',
              node_id: 'primary-7',
            },
            values: [
              [1788274980, '5400.880387571014323'],
              [1788275040, '7400.5329881409856885'],
              [1788275100, '6300.234330603374218'],
              [1788275160, '6300.004348553231641'],
              [1788275220, '6300.470489884656909'],
              [1788275280, '6300.066176470600393'],
              [1788275340, '7300.029288702933871'],
              [1788275400, '6300.506104699756948'],
              [1788275460, '6300.287625418047718'],
              [1788275520, '6300.831056314581446'],
              [1788275580, '6300.231155778880032'],
              [1788275640, '7300.052139037428503'],
              [1788275700, '5300.951186894027878'],
              [1788275760, '6300.275100401643805'],
              [1788275820, '6300.8170426064981235'],
              [1788275880, '5300.855780491900569'],
              // [1788275940, '7.769423558864618'],
              // [1788276000, '5.848930481291548'],
              // [1788276060, '6.349206349186601'],
              // [1788276120, '6.465085198818912'],
              // [1788276180, '5.970898143485988'],
              // [1788276240, '7.531730126915917'],
              // [1788276300, '5.854800936762078'],
              // [1788276360, '7.082011023914329'],
              // [1788276420, '6.751336898359536'],
              // [1788276480, '6.285523236372758'],
              // [1788276540, '7.399365291460591'],
              // [1788276600, '6.071249372845716'],
              // [1788276660, '6.298028733685413'],
              // [1788276720, '6.454849498339146'],
              // [1788276780, '6.149732620327823'],
              // [1788276840, '7.3801970278603735'],
              // [1788276900, '6.2855232363756075'],
              // [1788276960, '6.496325985324154'],
              // [1788277020, '6.507193041157474'],
              // [1788277080, '6.144598430444436'],
              // [1788277140, '7.4402273867412685'],
              // [1788277200, '6.36697860959926'],
              // [1788277260, '6.417112299465824'],
              // [1788277320, '6.224899598400797'],
              // [1788277380, '6.135071882312214'],
              // [1788277440, '7.134502923978106'],
              // [1788277500, '5.850885991311126'],
              // [1788277560, '5.9039973239497066'],
              // [1788277620, '6.619859578759746'],
              // [1788277680, '6.183155080181965'],
              // [1788277740, '7.405549983326195'],
              // [1788277800, '6.195724782876882'],
              // [1788277860, '6.135071882298656'],
              // [1788277920, '6.715669896447705'],
              // [1788277980, '6.019060357811524'],
              // [1788278040, '7.331329325296777'],
              // [1788278100, '6.003344481612536'],
              // [1788278160, '5.847953216350503'],
              // [1788278220, '6.618753133913918'],
              // [1788278280, '6.184188534142064'],
              // [1788278340, '7.318295739398383'],
              // [1788278400, '5.784985788327566'],
              // [1788278460, '6.2510446264479045'],
              // [1788278520, '6.479625918489283'],
              // [1788278580, '6.1903965199710775'],
            ],
          },
          {
            metric: {
              metric_name: 'Others',
            },
            values: [
              [1788274980, '5400.880387571014323'],
              [1788275040, '7400.5329881409856885'],
              [1788275100, '6300.234330603374218'],
              [1788275160, '6300.004348553231641'],
              [1788275220, '6300.470489884656909'],
              [1788275280, '6300.066176470600393'],
              [1788275340, '7300.029288702933871'],
              [1788275400, '6300.506104699756948'],
              [1788275460, '6300.287625418047718'],
              [1788275520, '6300.831056314581446'],
              [1788275580, '6300.231155778880032'],
              [1788275640, '7300.052139037428503'],
              [1788275700, '5300.951186894027878'],
              [1788275760, '6300.275100401643805'],
              [1788275820, '6300.8170426064981235'],
              [1788275880, '5300.855780491900569'],
            ],
          },
        ],
        aggregations: [
          {
            metric: 'sum_inference_tokens_usage',
            stats: {
              avg: 6.5,
              min: 5.8,
              max: 7.4,
              sum: 6500,
              last: 6.1,
            },
          },
          {
            metric: 'avg_inference_tokens_ttft_ms_p95',
            stats: {
              avg: 6.5,
              min: 5.8,
              max: 7.4,
              sum: 65,
              last: 6.1,
            },
          },
        ],
        resultType: 'matrix',
      },
      isPartial: false,
      stats: {
        executionTimeMsec: 7,
        seriesFetched: '78',
      },
      status: 'success',
    };

    return HttpResponse.json(response);
  }),
  http.get('*/src/routes/*LazyRoutes', ({ request }) => {
    return new Response('export const module = {};', {
      headers: {
        'Content-Type': 'application/javascript',
      },
    });
  }),
  http.get('*/monitor/streams', () => {
    return HttpResponse.json(
      makeResourcePage(
        streamFactory.buildList(10, {
          details: { sub_types: ['management_events', 'login_events'] },
        })
      )
    );
  }),
  ...entityTransfers,
  ...statusPage,
  ...databases,
  ...vpc,
  ...entities,
  ...netLoadBalancers,
  ...marketplace,
  http.get('*/v4/maintenance/policies', () => {
    return HttpResponse.json(
      makeResourcePage(maintenancePolicyFactory.buildList(2))
    );
  }),
];
