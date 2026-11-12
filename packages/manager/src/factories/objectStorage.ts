import { Factory } from '@linode/utilities';

import type {
  ObjectStorageBucket,
  ObjectStorageBucketAccess,
  ObjectStorageEndpoint,
  ObjectStorageKey,
  ObjectStorageObject,
  ObjectStorageRegion,
} from '@linode/api-v4/lib/object-storage/types';

type ObjectStorageBucketFactoryOptions = Pick<
  Required<ObjectStorageBucket>,
  'endpoint_type' | 'objects' | 'region' | 'size'
> & {
  actualCluster: string;
  returnedCluster?: string;
};

const makeStorageBucketFactory = (options: ObjectStorageBucketFactoryOptions) =>
  Factory.Sync.makeFactory<ObjectStorageBucket>({
    hostname: Factory.each(
      (i) => `obj-bucket-${i}.${options.actualCluster}.linodeobjects.com`
    ),
    label: Factory.each((i) => `obj-bucket-${i}`),
    created: '2019-12-12T00:00:00',
    region: options.region,
    cluster: options.returnedCluster ?? options.actualCluster,
    endpoint_type: options.endpoint_type,
    s3_endpoint: `${options.actualCluster}.linodeobjects.com`,
    objects: options.objects,
    size: options.size,
  });

export const objectStorageBucketFactory = makeStorageBucketFactory({
  actualCluster: 'us-east-1',
  endpoint_type: 'E1',
  region: 'us-east',
  objects: 103,
  size: 999999,
});

export const objectStorageBucketAccessFactory =
  Factory.Sync.makeFactory<ObjectStorageBucketAccess>({
    acl: 'private',
    acl_xml:
      '<AccessControlPolicy xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Owner><ID>2a2ce653-20dd-43f1-b803-e8a924ee6374</ID><DisplayName>2a2ce653-20dd-43f1-b803-e8a924ee6374</DisplayName></Owner><AccessControlList><Grant><Grantee xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:type="CanonicalUser"><ID>2a2ce653-20dd-43f1-b803-e8a924ee6374</ID><DisplayName>2a2ce653-20dd-43f1-b803-e8a924ee6374</DisplayName></Grantee><Permission>FULL_CONTROL</Permission></Grant></AccessControlList></AccessControlPolicy>',
    cors_enabled: true,
    cors_xml:
      '<CORSConfiguration><CORSRule><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>DELETE</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedMethod>POST</AllowedMethod><AllowedOrigin>*</AllowedOrigin><AllowedHeader>*</AllowedHeader></CORSRule></CORSConfiguration>',
  });

// TODO: OBJ Gen2 - Once we eliminate legacy and Gen1 support, we can rename this to `objectStorageBucketFactory` and set it as the default.
export const objectStorageBucketFactoryGen2 = makeStorageBucketFactory({
  actualCluster: 'us-iad-12',
  returnedCluster: '',
  endpoint_type: 'E3',
  region: 'us-iad',
  objects: 103,
  size: 999999,
});

export const objectStorageObjectFactory =
  Factory.Sync.makeFactory<ObjectStorageObject>({
    etag: '9f254c71e28e033bf9e0e5262e3e72ab',
    last_modified: '2019-01-01T01:23:45',
    name: Factory.each((id) => `example-${id}`),
    owner: 'bfc70ab2-e3d4-42a4-ad55-83921822270c',
    size: 1024,
  });

// Generate fake access_key and secret_key on the fly.
export const objectStorageKeyFactory =
  Factory.Sync.makeFactory<ObjectStorageKey>({
    access_key: Factory.each((id) => `FAKeACCeSsKEy${id}`),
    bucket_access: null,
    id: Factory.each((id) => id),
    key_class: 'E',
    label: Factory.each((id) => `access-key-${id}`),
    limited: false,
    regions: [
      { id: 'us-east', endpoint_type: 'E1', s3_endpoint: 'us-east.com' },
    ],
    secret_key: Factory.each((id) => `FAkeSECretkEY${id}`),
  });

export const makeObjectsPage = (
  e: ObjectStorageObject[],
  override: { is_truncated: boolean; next_marker: null | string }
) => ({
  data: e,
  is_truncated: override.is_truncated || false,
  next_marker: override.next_marker || null,
});

export const staticObjects = objectStorageObjectFactory.buildList(250);

export const objectStorageEndpointsFactory =
  Factory.Sync.makeFactory<ObjectStorageEndpoint>({
    country: 'us',
    endpoint_type: 'E2',
    region: 'us-east',
    region_label: 'Newark, NJ',
    s3_endpoint: 'us-east-1.linodeobjects.com',
    supported_key_classes: ['E'],
  });

export const objectStorageRegionFactory =
  Factory.Sync.makeFactory<ObjectStorageRegion>({
    country: 'us',
    id: 'us-sea',
    label: 'Seattle, WA',
    supported_endpoint_types: ['E1'],
    supported_key_classes: ['E'],
  });
