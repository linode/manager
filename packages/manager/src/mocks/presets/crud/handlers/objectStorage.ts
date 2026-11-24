import { http } from 'msw';

import {
  objectStorageBucketAccessFactory,
  objectStorageBucketFactory,
  objectStorageEndpointsFactory,
  objectStorageRegionFactory,
} from 'src/factories/objectStorage';
import {
  makeNotFoundResponse,
  makePaginatedResponse,
  makeResponse,
} from 'src/mocks/utilities/response';

import type {
  ObjectStorageBucket,
  ObjectStorageBucketAccess,
  ObjectStorageEndpoint,
  ObjectStorageRegion,
} from '@linode/api-v4';
import type { StrictResponse } from 'msw';
import type {
  APIErrorResponse,
  APIPaginatedResponse,
} from 'src/mocks/utilities/response';

const mockObjectStorageRegions = [
  objectStorageRegionFactory.build({
    country: 'de',
    id: 'de-fra-2',
    label: 'Frankfurt 2, DE',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'sg',
    id: 'sg-sin-2',
    label: 'Singapore 2, SG',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'fr',
    id: 'fr-par',
    label: 'Paris, FR',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build(),
  objectStorageRegionFactory.build({
    id: 'us-lax',
    label: 'Los Angeles, CA',
    supported_endpoint_types: ['E3', 'E1'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'id',
    id: 'id-cgk',
    label: 'Jakarta, ID',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'gb',
    id: 'gb-lon',
    label: 'London, GB',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'in',
    id: 'in-maa',
    label: 'Chennai, IN',
    supported_endpoint_types: ['E2'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'no',
    id: 'no-osl-1',
    label: 'Oslo',
    supported_endpoint_types: ['E2'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'jp',
    id: 'jp-tyo-3',
    label: 'Tokyo 3, JP',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    id: 'us-iad-2',
    label: 'Washington 2, DC',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    id: 'us-ord',
    label: 'Chicago, IL',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'br',
    id: 'br-gru',
    label: 'Sao Paulo, BR',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['E'],
  }),
  objectStorageRegionFactory.build({
    country: 'nl',
    id: 'nl-ams-obj',
    label: 'Amsterdam, NL',
    supported_endpoint_types: ['IA0'],
    supported_key_classes: ['IA'],
  }),
  objectStorageRegionFactory.build({
    id: 'us-iad-3',
    label: 'Washington 3, DC',
    supported_endpoint_types: ['IA0'],
    supported_key_classes: ['IA'],
  }),
  objectStorageRegionFactory.build({
    id: 'us-ord-1',
    label: 'Chicago 1, IL',
    supported_endpoint_types: ['IA0'],
    supported_key_classes: ['IA'],
  }),
  objectStorageRegionFactory.build({
    id: 'br-gru-1',
    label: 'Sao Paulo 1, BR',
    supported_endpoint_types: ['IA0'],
    supported_key_classes: ['IA'],
  }),
];

export const mockObjectStorageEndpoints = mockObjectStorageRegions.flatMap(
  (region) =>
    region.supported_endpoint_types.flatMap((endpointType) => {
      const endpointHostnames =
        region.id === 'us-sea'
          ? ['us-sea-1.linodeobjects.com', 'us-sea-2.linodeobjects.com']
          : [
              region.id === 'us-lax' && endpointType === 'E3'
                ? 'us-lax-4.linodeobjects.com'
                : `${region.id}-1.linodeobjects.com`,
            ];

      return endpointHostnames.map((s3_endpoint) =>
        objectStorageEndpointsFactory.build({
          country: region.country,
          endpoint_type: endpointType,
          region: region.id,
          region_label: region.label,
          s3_endpoint,
          supported_key_classes: region.supported_key_classes,
        })
      );
    })
);

const mockObjectStorageBuckets = mockObjectStorageEndpoints.flatMap(
  ({ endpoint_type, region, s3_endpoint }) => {
    if (!s3_endpoint) {
      return [];
    }

    return objectStorageBucketFactory
      .buildList(4, {
        cluster:
          endpoint_type === 'E3' ||
          endpoint_type === 'E2' ||
          endpoint_type === 'IA0'
            ? ''
            : s3_endpoint.replace('.linodeobjects.com', ''),
        endpoint_type,
        objects:
          endpoint_type === 'IA0' ? null : Math.floor(Math.random() * 1000000),
        region,
        s3_endpoint,
        size:
          endpoint_type === 'IA0' ? null : Math.floor(Math.random() * 1000000),
      })
      .map((bucket) => ({
        ...bucket,
        hostname: `${bucket.label}.${s3_endpoint}`,
      }));
  }
);

export const getObjectStorageBuckets = () => [
  http.get(
    /\/v4(?:beta)?\/object-storage\/buckets\/(?<region>[^/]+)$/,
    ({
      params,
      request,
    }): StrictResponse<
      APIErrorResponse | APIPaginatedResponse<ObjectStorageBucket>
    > => {
      if (!mockObjectStorageRegions.some(({ id }) => id === params.region)) {
        return makeNotFoundResponse();
      }

      return makePaginatedResponse({
        data: mockObjectStorageBuckets.filter(
          ({ region }) => region === params.region
        ),
        request,
      });
    }
  ),
];

export const getObjectStorageBucketAccess = () => [
  http.get(
    /\/v4(?:beta)?\/object-storage\/buckets\/(?<region>[^/]+)\/(?<bucketName>[^/]+)\/access$/,
    ({
      params,
    }): StrictResponse<APIErrorResponse | ObjectStorageBucketAccess> => {
      const bucket = mockObjectStorageBuckets.find(
        ({ label, region }) =>
          label === params.bucketName && region === params.region
      );

      if (!bucket) {
        return makeNotFoundResponse();
      }

      const supportsCors =
        bucket.endpoint_type !== 'E2' && bucket.endpoint_type !== 'E3';

      return makeResponse(
        objectStorageBucketAccessFactory.build(
          supportsCors ? {} : { cors_enabled: null, cors_xml: null }
        )
      );
    }
  ),
];

export const getObjectStorageRegions = () => [
  http.get(
    /\/v4(?:beta)?\/object-storage\/regions$/,
    ({
      request,
    }): StrictResponse<
      APIErrorResponse | APIPaginatedResponse<ObjectStorageRegion>
    > =>
      makePaginatedResponse({
        data: mockObjectStorageRegions,
        request,
      })
  ),
];

export const getObjectStorageEndpoints = () => [
  http.get(
    /\/v4(?:beta)?\/object-storage\/endpoints$/,
    ({
      request,
    }): StrictResponse<
      APIErrorResponse | APIPaginatedResponse<ObjectStorageEndpoint>
    > =>
      makePaginatedResponse({
        data: mockObjectStorageEndpoints,
        request,
      })
  ),
];
