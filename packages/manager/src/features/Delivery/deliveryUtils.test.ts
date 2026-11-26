import {
  authenticationType,
  contentType,
  destinationType,
  streamType,
} from '@linode/api-v4';
import { expect } from 'vitest';

import { streamFactory } from 'src/factories';
import {
  getAuthenticationTypeOption,
  getContentTypeOption,
  getDestinationPayloadDetails,
  getDestinationTypeOption,
  getStreamPayloadDetails,
  getStreamTypeOption,
  isStreamCreationLimitReached,
} from 'src/features/Delivery/deliveryUtils';
import {
  authenticationTypeOptions,
  contentTypeOptions,
  destinationTypeOptions,
  streamTypeOptions,
} from 'src/features/Delivery/Shared/types';

import type {
  AkamaiObjectStorageDetailsExtended,
  AkamaiObjectStorageDetailsPayload,
  CustomHTTPSDetails,
  CustomHTTPSDetailsExtended,
  StreamsQuota,
  TrafficPeakDetailsExtended,
} from '@linode/api-v4';

describe('delivery utils functions', () => {
  describe('getDestinationTypeOption ', () => {
    it('should return option for CustomHttps', () => {
      const result = getDestinationTypeOption(destinationType.CustomHttps);
      expect(result).toEqual(destinationTypeOptions[0]);
    });
    it('should return option option for AkamaiObjectStorage', () => {
      const result = getDestinationTypeOption(
        destinationType.AkamaiObjectStorage
      );
      expect(result).toEqual(destinationTypeOptions[1]);
    });

    it('should return undefined when no option is a match', () => {
      const result = getDestinationTypeOption('invalid');
      expect(result).toBeUndefined();
    });
  });

  describe('getStreamTypeOption', () => {
    it('should return option for AuditLogs', () => {
      const result = getStreamTypeOption(streamType.AuditLogs);
      expect(result).toEqual(streamTypeOptions[0]);
    });

    it('should return option for LKEAuditLogs', () => {
      const result = getStreamTypeOption(streamType.LKEAuditLogs);
      expect(result).toEqual(streamTypeOptions[1]);
    });

    it.each([
      [streamType.VPNGW_IPSec, 'VPN Gateway IPSec Logs'],
      [streamType.VPNGW_BGP, 'VPN Gateway BGP Logs'],
    ])('should return option for %s', (type, label) => {
      const result = getStreamTypeOption(type);
      expect(result).toEqual({ label, value: type });
    });

    it('should return undefined when no option is a match', () => {
      const result = getStreamTypeOption('invalid');
      expect(result).toBeUndefined();
    });
  });

  describe('getStreamPayloadDetails', () => {
    describe.each([streamType.VPNGW_IPSec, streamType.VPNGW_BGP])(
      'and %s stream type',
      (type) => {
        it('should return details with vpn_gateway_ids unchanged', () => {
          const details = { vpn_gateway_ids: [1, 2] };

          expect(getStreamPayloadDetails(type, details)).toEqual({
            vpn_gateway_ids: [1, 2],
          });
        });

        it('should return null when details are null', () => {
          expect(getStreamPayloadDetails(type, null)).toBeNull();
        });
      }
    );
  });

  describe('getAuthenticationTypeOption', () => {
    it('should return option for basic authentication', () => {
      const result = getAuthenticationTypeOption(authenticationType.Basic);
      expect(result).toEqual(authenticationTypeOptions[0]);
    });

    it('should return option for bearer token authentication', () => {
      const result = getAuthenticationTypeOption(
        authenticationType.BearerToken
      );
      expect(result).toEqual(authenticationTypeOptions[1]);
    });

    it('should return option for none authentication', () => {
      const result = getAuthenticationTypeOption(authenticationType.None);
      expect(result).toEqual(authenticationTypeOptions[2]);
    });

    it('should return undefined when no option is a match', () => {
      const result = getAuthenticationTypeOption('invalid');
      expect(result).toBeUndefined();
    });
  });

  describe('getContentTypeOption', () => {
    it('should return option for application/json', () => {
      const result = getContentTypeOption(contentType.Json);
      expect(result).toEqual(contentTypeOptions[0]);
    });

    it('should return option for application/json; charset=utf-8', () => {
      const result = getContentTypeOption(contentType.JsonUtf8);
      expect(result).toEqual(contentTypeOptions[1]);
    });

    it('should return undefined when no option is a match', () => {
      const result = getContentTypeOption('invalid');
      expect(result).toBeUndefined();
    });
  });

  describe('given getDestinationPayloadDetails ', () => {
    describe('and AkamaiObjectStorage destination type ', () => {
      const baseAkamaiObjectStorageDetails: AkamaiObjectStorageDetailsExtended =
        {
          path: 'testpath',
          access_key_id: 'keyId',
          access_key_secret: 'secret',
          bucket_name: 'name',
          host: 'host',
        };

      it('should return payload details with path', () => {
        const result = getDestinationPayloadDetails(
          baseAkamaiObjectStorageDetails,
          destinationType.AkamaiObjectStorage
        ) as AkamaiObjectStorageDetailsPayload;

        expect(result.path).toEqual(baseAkamaiObjectStorageDetails.path);
      });

      it('should trim the endpoint without modifying form values', () => {
        const details = {
          ...baseAkamaiObjectStorageDetails,
          host: ' \t test.com \n ',
          path: '',
        };

        expect(
          getDestinationPayloadDetails(
            details,
            destinationType.AkamaiObjectStorage
          )
        ).toEqual({
          access_key_id: 'keyId',
          access_key_secret: 'secret',
          bucket_name: 'name',
          host: 'test.com',
        });
        expect(details.host).toBe(' \t test.com \n ');
      });

      it('should return details without path property', () => {
        const result = getDestinationPayloadDetails(
          {
            ...baseAkamaiObjectStorageDetails,
            path: '',
          },
          destinationType.AkamaiObjectStorage
        ) as AkamaiObjectStorageDetailsPayload;

        expect(result.path).toEqual(undefined);
      });
    });

    it.each([destinationType.CustomHttps, destinationType.TrafficPeak])(
      'should trim the %s endpoint URL without modifying form values',
      (type) => {
        const details: CustomHTTPSDetailsExtended | TrafficPeakDetailsExtended =
          {
            authentication: {
              type: 'basic',
              details: {
                basic_authentication_user: 'user',
                basic_authentication_password: 'password',
              },
            },
            content_type: 'application/json',
            data_compression: 'gzip',
            endpoint_url: ' \t https://example.com \n ',
          };

        expect(getDestinationPayloadDetails(details, type)).toEqual({
          authentication: details.authentication,
          data_compression: 'gzip',
          endpoint_url: 'https://example.com',
          content_type: 'application/json',
        });
        expect(details.endpoint_url).toBe(' \t https://example.com \n ');
      }
    );

    describe('and CustomHttps destination type', () => {
      const baseCustomHTTPSDetails: CustomHTTPSDetailsExtended = {
        authentication: {
          type: 'none',
        },
        data_compression: 'gzip',
        endpoint_url: 'https://example.com',
      };

      it('should return details unchanged when all optional fields are populated', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          content_type: 'application/json',
          client_certificate_details: {
            client_ca_certificate: 'cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            tls_hostname: 'hostname',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        );

        expect(result).toEqual(details);
      });

      it('should omit content_type when it is null', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          content_type: null,
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetails;

        expect(result.content_type).toBeUndefined();
      });

      it('should omit client_certificate_details when all its properties are empty strings', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: '',
            client_certificate: '',
            client_private_key: '',
            tls_hostname: '',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeUndefined();
      });

      it('should omit client_certificate_details when all its properties are not defined', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {},
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeUndefined();
      });

      it('should omit client_certificate_details when any of [client_certificate, client_ca_certificate, client_private_key] properties is empty', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'some-cert',
            client_certificate: '',
            client_private_key: 'key',
            tls_hostname: 'hostname',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeUndefined();
      });

      it('should keep client_certificate_details when all properties have values', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            tls_hostname: 'hostname',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(result.client_certificate_details).toEqual(
          details.client_certificate_details
        );
      });

      it('should trim TLS hostname without changing form values or certificate secrets', () => {
        const certDetails = {
          client_ca_certificate: ' ca-cert ',
          client_certificate: ' cert ',
          client_private_key: ' key ',
          client_private_key_passphrase: ' passphrase ',
          tls_hostname: ' \t tls.example.com \n ',
        };
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          content_type: 'application/json',
          client_certificate_details: certDetails,
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        );

        expect(result).toEqual({
          ...baseCustomHTTPSDetails,
          content_type: 'application/json',
          client_certificate_details: {
            client_ca_certificate: ' ca-cert ',
            client_certificate: ' cert ',
            client_private_key: ' key ',
            client_private_key_passphrase: ' passphrase ',
            tls_hostname: 'tls.example.com',
          },
        });
        expect(details.client_certificate_details).toBe(certDetails);
        expect(certDetails.tls_hostname).toBe(' \t tls.example.com \n ');
      });

      it('should keep client_certificate_details when all of of [client_certificate, client_ca_certificate, client_private_key] properties have values but tls_hostname is empty', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(result.client_certificate_details).toEqual(
          details.client_certificate_details
        );
      });

      it('should omit both content_type and client_certificate_details when both are empty', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          content_type: null,
          client_certificate_details: {
            client_ca_certificate: '',
            client_certificate: '',
            client_private_key: '',
            tls_hostname: '',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.content_type).toBeUndefined();
        expect(result.client_certificate_details).toBeUndefined();
      });

      it('should omit tls_hostname from client_certificate_details when it is an empty string', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            tls_hostname: '',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(result.client_certificate_details?.tls_hostname).toBeUndefined();
        expect(result.client_certificate_details).toEqual({
          client_ca_certificate: 'ca-cert',
          client_certificate: 'cert',
          client_private_key: 'key',
        });
      });

      it('should omit tls_hostname from client_certificate_details when it is whitespace', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            tls_hostname: '   ',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(result.client_certificate_details?.tls_hostname).toBeUndefined();
        expect(result.client_certificate_details).toEqual({
          client_ca_certificate: 'ca-cert',
          client_certificate: 'cert',
          client_private_key: 'key',
        });
      });

      it('should include client_private_key_passphrase when all required fields and passphrase are provided', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            client_private_key_passphrase: 'passphrase-value',
            tls_hostname: 'hostname',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(result.client_certificate_details).toEqual(
          details.client_certificate_details
        );
      });

      it('should omit client_private_key_passphrase when it is empty string', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: 'ca-cert',
            client_certificate: 'cert',
            client_private_key: 'key',
            client_private_key_passphrase: '',
            tls_hostname: 'hostname',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeDefined();
        expect(
          result.client_certificate_details?.client_private_key_passphrase
        ).toBeUndefined();
        expect(result.client_certificate_details).toEqual({
          client_ca_certificate: 'ca-cert',
          client_certificate: 'cert',
          client_private_key: 'key',
          tls_hostname: 'hostname',
        });
      });

      it('should omit client_certificate_details when required fields are present but only passphrase is filled', () => {
        const details: CustomHTTPSDetailsExtended = {
          ...baseCustomHTTPSDetails,
          client_certificate_details: {
            client_ca_certificate: '',
            client_certificate: '',
            client_private_key: '',
            client_private_key_passphrase: 'passphrase-value',
            tls_hostname: '',
          },
        };

        const result = getDestinationPayloadDetails(
          details,
          destinationType.CustomHttps
        ) as CustomHTTPSDetailsExtended;

        expect(result.client_certificate_details).toBeUndefined();
      });
    });

    describe('isStreamCreationLimitReached', () => {
      it('returns false when quotas are missing', () => {
        expect(isStreamCreationLimitReached(undefined, undefined)).toBe(false);
      });

      it('returns true when all stream type quotas are reached', () => {
        const streams = [
          streamFactory.build({ type: streamType.AuditLogs }),
          streamFactory.build({ type: streamType.LKEAuditLogs }),
        ];
        const quotas: StreamsQuota[] = [
          {
            description: 'Current number of streams per account',
            quota_id: 'aclp_logs',
            quota_limit: 1,
            quota_name: 'Number of Streams per type',
            quota_type: 'logs-streams-audit_logs',
          },
          {
            description: 'Current number of streams per account',
            quota_id: 'aclp_lke_logs',
            quota_limit: 1,
            quota_name: 'Number of LKE Streams per type',
            quota_type: 'logs-streams-lke_audit_logs',
          },
        ];

        expect(isStreamCreationLimitReached(quotas, streams)).toBe(true);
      });

      it('returns false when at least one stream type quota is not reached', () => {
        const streams = [streamFactory.build({ type: streamType.AuditLogs })];
        const quotas: StreamsQuota[] = [
          {
            description: 'Current number of streams per account',
            quota_id: 'aclp_logs',
            quota_limit: 1,
            quota_name: 'Number of Streams per type',
            quota_type: 'logs-streams-audit_logs',
          },
          {
            description: 'Current number of streams per account',
            quota_id: 'aclp_lke_logs',
            quota_limit: 2,
            quota_name: 'Number of LKE Streams per type',
            quota_type: 'logs-streams-lke_audit_logs',
          },
        ];

        expect(isStreamCreationLimitReached(quotas, streams)).toBe(false);
      });
    });
  });
});
