import { destinationType, streamType, subType } from '@linode/api-v4';
import { omitProps } from '@linode/ui';
import { DateTime } from 'luxon';
import { http } from 'msw';

import {
  akamaiObjectStorageDestinationFactory,
  customHttpsDestinationFactory,
  streamFactory,
  trafficPeakDestinationFactory,
} from 'src/factories';
import { mswDB } from 'src/mocks/indexedDB';
import { queueEvents } from 'src/mocks/utilities/events';
import {
  makeErrorResponse,
  makeNotFoundResponse,
  makePaginatedResponse,
  makeResponse,
} from 'src/mocks/utilities/response';

import type {
  AkamaiObjectStorageDetails,
  AkamaiObjectStorageDetailsPayload,
  CreateDestinationPayload,
  CustomHTTPSDetailsExtended,
  Destination,
  Stream,
  StreamDetailsType,
  StreamType,
  TrafficPeakDetailsExtended,
} from '@linode/api-v4';
import type { StrictResponse } from 'msw';
import type { MockState } from 'src/mocks/types';
import type {
  APIErrorResponse,
  APIPaginatedResponse,
} from 'src/mocks/utilities/response';

const getMockStreamDetails = (
  type: StreamType,
  details: StreamDetailsType
): StreamDetailsType =>
  type === streamType.AuditLogs
    ? {
        sub_types: details?.sub_types ?? [
          subType.ManagementEvents,
          subType.LoginEvents,
        ],
      }
    : details;

export const getStreams = () => [
  http.get(
    '*/v4/monitor/streams',
    async ({
      request,
    }): Promise<
      StrictResponse<APIErrorResponse | APIPaginatedResponse<Stream>>
    > => {
      const streams = await mswDB.getAll('streams');

      if (!streams) {
        return makeNotFoundResponse();
      }

      return makePaginatedResponse({
        data: streams.map((stream) => ({
          ...stream,
          details: getMockStreamDetails(stream.type, stream.details),
        })),
        request,
      });
    }
  ),
  http.get(
    '*/v4/monitor/streams/:id',
    async ({ params }): Promise<StrictResponse<APIErrorResponse | Stream>> => {
      const id = Number(params.id);
      const stream = await mswDB.get('streams', id);

      if (!stream) {
        return makeNotFoundResponse();
      }

      return makeResponse({
        ...stream,
        details: getMockStreamDetails(stream.type, stream.details),
      });
    }
  ),
];

export const createStreams = (mockState: MockState) => [
  http.post(
    '*/v4/monitor/streams',
    async ({ request }): Promise<StrictResponse<APIErrorResponse | Stream>> => {
      const payload = await request.clone().json();
      const destinations = await mswDB.getAll('destinations');

      const stream = streamFactory.build({
        label: payload['label'],
        type: payload['type'],
        destinations: payload['destinations'].map((destinationId: number) =>
          destinations?.find(({ id }) => id === destinationId)
        ),
        details: getMockStreamDetails(
          payload['type'],
          payload['details'] ?? null
        ),
        created: DateTime.now().toISO({ includeOffset: false }),
        updated: DateTime.now().toISO({ includeOffset: false }),
      });

      await mswDB.add('streams', stream, mockState);

      queueEvents({
        event: {
          action: 'stream_create',
          entity: {
            id: stream.id,
            label: stream.label,
            type: 'stream',
            url: `/v4/delivery/streams`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse(stream);
    }
  ),
];

export const updateStream = (mockState: MockState) => [
  http.put(
    '*/v4/monitor/streams/:id',
    async ({
      params,
      request,
    }): Promise<StrictResponse<APIErrorResponse | Stream>> => {
      const id = Number(params.id);
      const stream = await mswDB.get('streams', id);

      if (!stream) {
        return makeNotFoundResponse();
      }

      const destinations = await mswDB.getAll('destinations');
      const payload = await request.clone().json();
      const { details } = payload;
      const preserveDetails =
        details === undefined ||
        (stream.type === streamType.AuditLogs && details === null);
      const updatedStream = {
        ...stream,
        ...payload,
        details: getMockStreamDetails(
          stream.type,
          preserveDetails ? stream.details : details
        ),
        destinations: payload['destinations'].map((destinationId: number) =>
          destinations?.find(({ id }) => id === destinationId)
        ),
        updated: DateTime.now().toISO({ includeOffset: false }),
      };

      await mswDB.update('streams', id, updatedStream, mockState);

      queueEvents({
        event: {
          action: 'stream_update',
          entity: {
            id: stream.id,
            label: stream.label,
            type: 'stream',
            url: `/v4/monitor/streams/${stream.id}`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse(updatedStream);
    }
  ),
];

export const deleteStream = (mockState: MockState) => [
  http.delete(
    '*/v4/monitor/streams/:id',
    async ({ params }): Promise<StrictResponse<APIErrorResponse | {}>> => {
      const id = Number(params.id);
      const stream = await mswDB.get('streams', id);

      if (!stream) {
        return makeNotFoundResponse();
      }

      await mswDB.delete('streams', id, mockState);

      queueEvents({
        event: {
          action: 'stream_delete',
          entity: {
            id: stream.id,
            label: stream.label,
            type: 'domain',
            url: `/v4/monitor/streams/${stream.id}`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse({});
    }
  ),
];

export const getDestinations = () => [
  http.get(
    '*/v4/monitor/streams/destinations',
    async ({
      request,
    }): Promise<
      StrictResponse<APIErrorResponse | APIPaginatedResponse<Destination>>
    > => {
      const destinations = await mswDB.getAll('destinations');

      if (!destinations) {
        return makeNotFoundResponse();
      }

      return makePaginatedResponse({
        data: destinations,
        request,
      });
    }
  ),
  http.get(
    '*/v4/monitor/streams/destinations/:id',
    async ({
      params,
    }): Promise<StrictResponse<APIErrorResponse | Destination>> => {
      const id = Number(params.id);
      const destination = await mswDB.get('destinations', id);

      if (!destination) {
        return makeNotFoundResponse();
      }

      return makeResponse(destination);
    }
  ),
];

export const createDestinations = (mockState: MockState) => [
  http.post(
    '*/v4/monitor/streams/destinations',
    async ({
      request,
    }): Promise<StrictResponse<APIErrorResponse | Destination>> => {
      const payload: CreateDestinationPayload = await request.clone().json();
      const { label, type, details } = payload;

      const created = DateTime.now().toISO({ includeOffset: false });
      const updated = DateTime.now().toISO({ includeOffset: false });
      const authDetails = (details as CustomHTTPSDetailsExtended)
        ?.authentication?.details
        ? omitProps(
            (details as CustomHTTPSDetailsExtended).authentication!
              .details! as unknown as Record<string, unknown>,
            [
              'basic_authentication_password',
              'basic_authentication_user',
              'bearer_token_authentication_value',
            ]
          )
        : undefined;
      const clientCertificateDetails = (details as CustomHTTPSDetailsExtended)
        .client_certificate_details
        ? omitProps(
            (details as CustomHTTPSDetailsExtended)
              .client_certificate_details! as any,
            ['client_private_key_passphrase', 'client_private_key']
          )
        : undefined;

      let destination;
      switch (type) {
        case destinationType.AkamaiObjectStorage:
          destination = akamaiObjectStorageDestinationFactory.build({
            label,
            type,
            details: {
              ...omitProps(details as AkamaiObjectStorageDetailsPayload, [
                'access_key_secret',
              ]),
              ...{
                path: (details as AkamaiObjectStorageDetails).path ?? null,
              },
            },
            created,
            updated,
          });
          break;
        case destinationType.CustomHttps:
          destination = customHttpsDestinationFactory.build({
            label,
            type,
            details: {
              ...details,
              authentication: {
                ...(details as CustomHTTPSDetailsExtended).authentication,
                details:
                  authDetails && Object.keys(authDetails).length === 0
                    ? undefined
                    : authDetails,
              },
              client_certificate_details: clientCertificateDetails,
              content_type: (details as CustomHTTPSDetailsExtended)
                .content_type,
              custom_headers: (details as CustomHTTPSDetailsExtended)
                .custom_headers,
            },
            created,
            updated,
          });
          break;
        case destinationType.TrafficPeak:
          destination = trafficPeakDestinationFactory.build({
            label,
            type,
            details: {
              ...details,
              authentication: {
                type: 'basic',
              },
              content_type: (details as TrafficPeakDetailsExtended)
                .content_type,
            },
            created,
            updated,
          });
          break;
      }

      await mswDB.add('destinations', destination, mockState);

      queueEvents({
        event: {
          action: 'destination_create',
          entity: {
            id: destination.id,
            label: destination.label,
            type: 'destination',
            url: `/v4/delivery/streams/destinations`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse(destination);
    }
  ),
];

export const updateDestination = (mockState: MockState) => [
  http.put(
    '*/v4/monitor/streams/destinations/:id',
    async ({
      params,
      request,
    }): Promise<StrictResponse<APIErrorResponse | Destination>> => {
      const id = Number(params.id);
      const destination = await mswDB.get('destinations', id);

      if (!destination) {
        return makeNotFoundResponse();
      }

      const payload = await request.clone().json();
      const [majorVersion, minorVersion] = destination.version.split('.');
      const updatedDestination = {
        ...destination,
        ...payload,
        version: `${majorVersion}.${+minorVersion + 1}`,
        updated: DateTime.now().toISO({ includeOffset: false }),
      };

      await mswDB.update('destinations', id, updatedDestination, mockState);

      queueEvents({
        event: {
          action: 'destination_update',
          entity: {
            id: destination.id,
            label: destination.label,
            type: 'stream',
            url: `/v4/monitor/streams/${destination.id}`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse(updatedDestination);
    }
  ),
];

export const deleteDestination = (mockState: MockState) => [
  http.delete(
    '*/v4/monitor/streams/destinations/:id',
    async ({ params }): Promise<StrictResponse<APIErrorResponse | {}>> => {
      const id = Number(params.id);
      const destination = await mswDB.get('destinations', id);
      const streams = await mswDB.getAll('streams');
      const currentlyAttachedDestinations = new Set(
        streams?.flatMap(({ destinations }) =>
          destinations?.map(({ id }) => id)
        )
      );

      if (!destination) {
        return makeNotFoundResponse();
      }

      if (currentlyAttachedDestinations.has(id)) {
        return makeErrorResponse(
          `Destination with id ${id} is attached to a stream and cannot be deleted`,
          409
        );
      }

      await mswDB.delete('destinations', id, mockState);

      queueEvents({
        event: {
          action: 'destination_delete',
          entity: {
            id: destination.id,
            label: destination.label,
            type: 'domain',
            url: `/v4/monitor/streams/${destination.id}`,
          },
        },
        mockState,
        sequence: [{ status: 'notification' }],
      });

      return makeResponse({});
    }
  ),
];

export const verifyDestination = () => [
  http.post(
    '*/v4/monitor/streams/destinations/verify',
    async (): Promise<StrictResponse<APIErrorResponse | {}>> => {
      return makeResponse({}, 200);
    }
  ),
];
