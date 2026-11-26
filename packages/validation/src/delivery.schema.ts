import ipaddr from 'ipaddr.js';
import {
  array,
  boolean,
  lazy,
  mixed,
  number,
  object,
  string,
  type TestContext,
  ValidationError,
} from 'yup';

import type { InferType, Schema } from 'yup';

const maxLength = 255;
const maxLengthMessage = 'Length must be 255 characters or less.';

const isValidUrl = (input: string, checkProtocol = true): boolean => {
  if (/\s/.test(input)) {
    return false;
  }

  try {
    const urlToCheck =
      checkProtocol || input.startsWith('http') ? input : `https://${input}`;

    const { protocol, hostname } = new URL(urlToCheck);

    return (
      ['http:', 'https:'].includes(protocol) &&
      !['127.0.0.1', '[::1]', 'localhost'].includes(hostname) &&
      (hostname.includes('.') || hostname.includes(':'))
    );
  } catch {
    return false;
  }
};

const hasIpAddress = (input: string): boolean => {
  try {
    const { hostname } = new URL(input);
    const unwrappedHostname =
      hostname.startsWith('[') && hostname.endsWith(']')
        ? hostname.slice(1, -1)
        : hostname;

    return ipaddr.isValid(unwrappedHostname);
  } catch {
    return false;
  }
};

// Logs Delivery Destination

const basicAuthenticationDetailsSchema = object({
  basic_authentication_user: string()
    .max(maxLength, maxLengthMessage)
    .required('Username is required for Basic authentication.'),
  basic_authentication_password: string()
    .max(maxLength, maxLengthMessage)
    .required('Password is required for Basic authentication.'),
});

const bearerTokenAuthenticationDetailsSchema = object({
  bearer_token_authentication_value: string()
    .max(8192, 'Length must be 8192 characters or less.')
    .required('Bearer token is required.'),
  bearer_token_authentication_header_name: string()
    .max(maxLength, maxLengthMessage)
    .optional(),
  bearer_token_authentication_token_prefix: string()
    .max(maxLength, maxLengthMessage)
    .optional(),
});

const authenticationSchema = object({
  type: string()
    .oneOf(['basic', 'none', 'bearer_token'])
    .required('Authentication Type is required.'),
  details: mixed()
    .defined()
    .when('type', ([type]) => {
      switch (type) {
        case 'basic':
          return basicAuthenticationDetailsSchema.required();

        case 'bearer_token':
          return bearerTokenAuthenticationDetailsSchema.required();

        default:
          return mixed()
            .nullable()
            .test(
              'null-or-undefined',
              'Username and password must be empty when authentication type is None.',
              (value) => !value,
            );
      }
    }) as Schema<
    | InferType<typeof basicAuthenticationDetailsSchema>
    | InferType<typeof bearerTokenAuthenticationDetailsSchema>
    | undefined
  >,
});

const hasValue = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0;

const clientCertificateDetailsSchema = object({
  tls_hostname: string()
    .trim()
    .max(maxLength, maxLengthMessage)
    .test(
      'is-valid-url',
      'TLS hostname must be a valid URL.',
      (value) => !value || isValidUrl(value, false),
    ),
  client_ca_certificate: string(),
  client_certificate: string(),
  client_private_key: string(),
  client_private_key_passphrase: string(),
}).test(
  'all-or-nothing-cert-details',
  'If any certificate detail is provided, all are required.',
  function (value) {
    if (!value) {
      return true;
    }

    const {
      client_ca_certificate,
      client_certificate,
      client_private_key,
      client_private_key_passphrase,
    } = value;
    const requiredFields = [
      client_ca_certificate,
      client_certificate,
      client_private_key,
    ];
    const hasAnyValue = requiredFields.some(hasValue);
    const hasAllValues = requiredFields.every(hasValue);

    if (!client_private_key && hasValue(client_private_key_passphrase)) {
      return this.createError({
        path: `${this.path}.client_private_key_passphrase`,
        message:
          'Private Key Passphrase must be empty when the Client Private Key is not provided.',
      });
    }

    if (!hasAnyValue || hasAllValues) {
      return true;
    }

    const errors: ValidationError[] = [];
    if (!hasValue(client_ca_certificate)) {
      errors.push(
        this.createError({
          path: `${this.path}.client_ca_certificate`,
          message:
            'CA Certificate is required when other client certificate details are provided.',
        }),
      );
    }
    if (!hasValue(client_certificate)) {
      errors.push(
        this.createError({
          path: `${this.path}.client_certificate`,
          message:
            'Client Certificate is required when other client certificate details are provided.',
        }),
      );
    }
    if (!hasValue(client_private_key)) {
      errors.push(
        this.createError({
          path: `${this.path}.client_private_key`,
          message:
            'Private Key is required for Certificate-Based (mTLS) authentication.',
        }),
      );
    }

    return new ValidationError(errors);
  },
);

const forbiddenCustomHeaderNames = [
  'content-type',
  'encoding',
  'authorization',
  'host',
  'akamai',
];

const customHeaderSchema = object({
  name: string()
    .max(maxLength, maxLengthMessage)
    .required('Custom Header name is required.')
    .test(
      'non-empty-name',
      'Custom Header name cannot be empty or whitespace only.',
      (value) => hasValue(value),
    )
    .test(
      'forbidden-custom-header-name',
      'This Custom Header name cannot be used.',
      (value) =>
        !forbiddenCustomHeaderNames.includes(value.trim().toLowerCase()),
    ),
  value: string()
    .max(maxLength, maxLengthMessage)
    .required('Custom Header value is required.')
    .test(
      'non-empty-value',
      'Custom Header value cannot be empty or whitespace only.',
      (value) => hasValue(value),
    ),
});

const customHeadersTestMessage =
  'Header name is already in use. Choose a different name.';
const customHeadersTest = (
  headers: undefined | { name: string; value: string }[],
  ctx: TestContext,
) => {
  if (!headers || headers.length === 0) {
    return true;
  }

  const seenNames = new Set<string>();
  const errors: ValidationError[] = [];

  headers.forEach((header, index: number) => {
    const trimmedName = header?.name?.trim().toLowerCase();
    if (!trimmedName) {
      return;
    }

    if (seenNames.has(trimmedName)) {
      errors.push(
        ctx.createError({
          path: `${ctx.path}[${index}].name`,
          message: customHeadersTestMessage,
        }),
      );
    } else {
      seenNames.add(trimmedName);
    }
  });

  return errors.length === 0 || new ValidationError(errors);
};

const customHTTPSDetailsSchema = object({
  authentication: authenticationSchema.required(),
  client_certificate_details: clientCertificateDetailsSchema.optional(),
  content_type: string()
    .oneOf(['application/json', 'application/json; charset=utf-8'])
    .nullable()
    .optional(),
  custom_headers: array()
    .of(customHeaderSchema)
    .min(1)
    .optional()
    .test('unique-header-names', customHeadersTestMessage, customHeadersTest),
  data_compression: string().oneOf(['gzip', 'None']).required(),
  endpoint_url: string()
    .trim()
    .max(maxLength, maxLengthMessage)
    .required('Endpoint URL is required.')
    .test(
      'is-not-ip-address',
      "IP addresses aren't allowed.",
      (value) => !hasIpAddress(value),
    )
    .test(
      'is-valid-url-hostname',
      'Endpoint URL must be a valid URL with a hostname.',
      (value) => isValidUrl(value),
    ),
});

const trafficPeakDetailsSchema = object({
  authentication: object({
    details: basicAuthenticationDetailsSchema.required(),
  }).required(),
  content_type: string().oneOf(['application/json']).required(),
  data_compression: string().oneOf(['gzip', 'None']).required(),
  endpoint_url: string()
    .trim()
    .max(maxLength, maxLengthMessage)
    .required('Endpoint URL is required.')
    .test(
      'is-not-ip-address',
      "IP addresses aren't allowed.",
      (value) => !hasIpAddress(value),
    )
    .test(
      'is-valid-url-hostname',
      'Endpoint URL must be a valid URL with a hostname.',
      (value) => isValidUrl(value),
    ),
});

const hostRgx =
  // eslint-disable-next-line sonarjs/slow-regex
  /(?<bucket>[a-z0-9-.]+)\.(?:s3(?:-accesspoint)?\.[a-z0-9-]+\.amazonaws\.com|(?!devcloud\.)[a-z0-9-]+\.(?:devcloud\.)?linodeobjects\.com)/;

const akamaiObjectStorageDetailsBaseSchema = object({
  host: string()
    .trim()
    .max(maxLength, maxLengthMessage)
    .required('Endpoint is required.')
    .test('is-valid-url', 'Endpoint must be a valid URL.', (value) =>
      isValidUrl(value, false),
    )
    .test(
      'host-must-match-with-bucket-name-if-provided',
      'Bucket name in the endpoint must match the name in the Bucket field.',
      (value, ctx) => {
        if (ctx.parent.bucket_name) {
          const groups = hostRgx.exec(value)?.groups;
          return groups ? groups.bucket === ctx.parent.bucket_name : true;
        }

        return true;
      },
    ),
  bucket_name: string()
    .required('Bucket name is required.')
    .min(3, 'Bucket name must be between 3 and 63 characters.')
    .matches(/^\S*$/, 'Bucket name must not contain spaces.')
    .matches(
      /^[a-z0-9].*[a-z0-9]$/,
      'Bucket name must start and end with a lowercase letter or number.',
    )
    .matches(
      /^(?!.*[.-]{2})[a-z0-9.-]+$/,
      'Bucket name must contain only lowercase letters, numbers, periods (.), and hyphens (-). Adjacent periods and hyphens are not allowed.',
    )
    .max(63, 'Bucket name must be between 3 and 63 characters.')
    .test(
      'bucket-name-same-in-host-if-provided',
      'Bucket must match the bucket name in the Endpoint prefix.',
      (value, ctx) => {
        if (ctx.parent.host) {
          const groups = hostRgx.exec(ctx.parent.host)?.groups;
          return groups ? groups.bucket === value : true;
        }

        return true;
      },
    ),
  path: string().max(maxLength, maxLengthMessage).defined(),
  access_key_id: string()
    .max(maxLength, maxLengthMessage)
    .required('Access Key is required.'),
  access_key_secret: string()
    .max(maxLength, maxLengthMessage)
    .required('Secret Key is required.'),
});

const akamaiObjectStorageDetailsPayloadSchema =
  akamaiObjectStorageDetailsBaseSchema.shape({
    path: string().max(maxLength, maxLengthMessage).optional(),
  });

const destinationSchemaBase = object().shape({
  label: string()
    .max(maxLength, maxLengthMessage)
    .required('Destination name is required.'),
  type: string()
    .oneOf(['akamai_object_storage', 'custom_https', 'traffic_peak'])
    .required(),
  details: mixed<
    | InferType<typeof akamaiObjectStorageDetailsBaseSchema>
    | InferType<typeof customHTTPSDetailsSchema>
    | InferType<typeof trafficPeakDetailsSchema>
  >()
    .defined()
    .required()
    .when('type', ([type]) => {
      switch (type) {
        case 'akamai_object_storage':
          return akamaiObjectStorageDetailsBaseSchema;

        case 'custom_https':
          return customHTTPSDetailsSchema;

        case 'traffic_peak':
          return trafficPeakDetailsSchema;

        default:
          return object().required();
      }
    }),
});

export const destinationFormSchema = destinationSchemaBase;

export const createDestinationSchema = destinationSchemaBase.shape({
  details: mixed<
    | InferType<typeof akamaiObjectStorageDetailsPayloadSchema>
    | InferType<typeof customHTTPSDetailsSchema>
    | InferType<typeof trafficPeakDetailsSchema>
  >()
    .defined()
    .required()
    .when('type', ([type]) => {
      switch (type) {
        case 'akamai_object_storage':
          return akamaiObjectStorageDetailsPayloadSchema;

        case 'custom_https':
          return customHTTPSDetailsSchema;

        case 'traffic_peak':
          return trafficPeakDetailsSchema;

        default:
          return object().required();
      }
    }),
});

export const updateDestinationSchema = createDestinationSchema
  .omit(['type'])
  .shape({
    details: lazy((value) => {
      if ('bucket_name' in value) {
        return akamaiObjectStorageDetailsPayloadSchema.noUnknown(
          'Object contains unknown fields for Akamai Object Storage Details.',
        );
      }
      if ('endpoint_url' in value) {
        return customHTTPSDetailsSchema.noUnknown(
          'Object contains unknown fields for Custom HTTPS Details.',
        );
      }

      // fallback schema: force error
      return mixed().test({
        name: 'details-schema',
        message: 'Details object does not match any known schema.',
        test: () => false,
      });
    }),
  });

// Logs Delivery Stream
const clusterRequiredMessage = 'At least one cluster must be selected.';

const lkeStreamDetailsBase = object({
  cluster_ids: array()
    .of(number().defined(clusterRequiredMessage))
    .when('is_auto_add_all_clusters_enabled', {
      is: false,
      then: (schema) =>
        schema.min(1, clusterRequiredMessage).required(clusterRequiredMessage),
    }),
  is_auto_add_all_clusters_enabled: boolean(),
});

const lkeStreamDetailsSchema = lkeStreamDetailsBase.test(
  'cluster_ids-or-all_clusters_enabled',
  'Either cluster_ids or is_auto_add_all_clusters_enabled should be set.',
  (value) => {
    const HasClusterIds = 'cluster_ids' in value;
    const HasAllClustersEnabled = 'is_auto_add_all_clusters_enabled' in value;
    return HasClusterIds !== HasAllClustersEnabled;
  },
);

const vpnGatewayRequiredMessage = 'At least one VPN gateway must be selected.';

const vpnStreamDetailsSchema = object({
  vpn_gateway_ids: array()
    .of(number().defined(vpnGatewayRequiredMessage))
    .min(1, vpnGatewayRequiredMessage)
    .required(vpnGatewayRequiredMessage),
});

const eventCategoryRequiredMessage =
  'At least one event category must be selected.';

const auditStreamDetailsSchema = object({
  sub_types: array()
    .of(
      mixed<'data_events' | 'login_events' | 'management_events'>()
        .oneOf(['data_events', 'login_events', 'management_events'])
        .defined(),
    )
    .min(1, eventCategoryRequiredMessage)
    .required(eventCategoryRequiredMessage),
}).default(undefined);

const streamSchemaBase = object({
  label: string()
    .min(3, 'Stream name must have at least 3 characters.')
    .max(maxLength, maxLengthMessage)
    .required('Stream name is required.'),
  status: mixed<
    'active' | 'deactivating' | 'failed' | 'inactive' | 'provisioning'
  >().oneOf(['active', 'deactivating', 'failed', 'inactive', 'provisioning']),
  type: string()
    .oneOf([
      'audit_logs',
      'lke_audit_logs',
      'vpngw_ipsec_logs',
      'vpngw_bgp_logs',
    ])
    .required('Stream type is required.'),
  destinations: array().of(number().defined()).ensure().min(1).required(),
  details: mixed().when('type', ([type, schema]) => {
    switch (type) {
      case 'audit_logs':
        return auditStreamDetailsSchema.nullable();
      case 'lke_audit_logs':
        return lkeStreamDetailsSchema.required();
      case 'vpngw_bgp_logs':
      case 'vpngw_ipsec_logs':
        return vpnStreamDetailsSchema.required();
      default:
        return schema.test('invalid-type', 'Unknown stream type.', () => false);
    }
  }),
});

export const createStreamSchema = streamSchemaBase;

export const updateStreamSchema = streamSchemaBase
  .omit(['type'])
  .shape({
    status: mixed<
      'active' | 'deactivating' | 'failed' | 'inactive' | 'provisioning'
    >()
      .oneOf(['active', 'deactivating', 'failed', 'inactive', 'provisioning'])
      .required(),
    details: lazy((value) => {
      if (
        value &&
        typeof value === 'object' &&
        ('cluster_ids' in value || 'is_auto_add_all_clusters_enabled' in value)
      ) {
        return lkeStreamDetailsSchema.required();
      } else if (
        value &&
        typeof value === 'object' &&
        'vpn_gateway_ids' in value
      ) {
        return vpnStreamDetailsSchema.required();
      }

      return auditStreamDetailsSchema.nullable();
    }),
  })
  .noUnknown('Object contains unknown fields.');

export const streamAndDestinationFormSchema = object({
  stream: streamSchemaBase.shape({
    destinations: array().of(number().required()).required(),
    details: mixed().when(
      ['type', '$auditLogEventCategoriesEnabled'],
      ([type, auditLogEventCategoriesEnabled], schema) => {
        switch (type) {
          case 'audit_logs':
            return auditLogEventCategoriesEnabled
              ? auditStreamDetailsSchema.required(eventCategoryRequiredMessage)
              : schema
                  .nullable()
                  .equals([null], 'Details must be null for audit_logs type.');
          case 'lke_audit_logs':
            return lkeStreamDetailsBase.required();
          case 'vpngw_bgp_logs':
          case 'vpngw_ipsec_logs':
            return vpnStreamDetailsSchema.required();
          default:
            return schema.test(
              'invalid-type',
              'Unknown stream type.',
              () => false,
            );
        }
      },
    ) as Schema<InferType<
      | typeof auditStreamDetailsSchema
      | typeof lkeStreamDetailsSchema
      | typeof vpnStreamDetailsSchema
    > | null>,
  }),
  destination: destinationFormSchema.defined().when('stream.destinations', {
    is: (value: never[]) => !value?.length,
    then: (schema) => schema,
    otherwise: (schema) =>
      schema.shape({
        details: mixed().strip(),
      }),
  }),
});
