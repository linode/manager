import { http } from 'msw';

import { objectStorageRegionFactory } from 'src/factories/objectStorage';
import { makePaginatedResponse } from 'src/mocks/utilities/response';

import type { ObjectStorageRegion } from '@linode/api-v4';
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
    supported_endpoint_types: ['E3'],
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
  // TODO: change to IA0 when it's added to ObjectStorageEndpointTypes.
  objectStorageRegionFactory.build({
    country: 'nl',
    id: 'nl-ams-obj',
    label: 'Amsterdam, NL',
    supported_endpoint_types: ['E3'],
    supported_key_classes: ['IA'],
  }),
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
