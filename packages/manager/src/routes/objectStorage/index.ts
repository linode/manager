import { createRoute } from '@tanstack/react-router';

import { rootRoute } from '../root';
import { ObjectStorageRoute } from './ObjectStorageRoute';

export interface ObjectStorageDetailSearchParams {
  prefix?: string;
}

export interface ObjectStorageBucketsFilters {
  endpoints?: string;
  regions?: string;
}

export const objectStorageRoute = createRoute({
  component: ObjectStorageRoute,
  getParentRoute: () => rootRoute,
  path: 'object-storage',
});

const objectStorageIndexRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: '/',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageSummaryLandingRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'summary',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageSummaryCreateBucketRoute = createRoute({
  getParentRoute: () => objectStorageSummaryLandingRoute,
  path: 'create-bucket',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageBucketsRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'buckets',
  validateSearch: (search: ObjectStorageBucketsFilters) => search,
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageBucketsLandingRoute = createRoute({
  getParentRoute: () => objectStorageBucketsRoute,
  path: '/',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageBucketsCreateBucketRoute = createRoute({
  getParentRoute: () => objectStorageBucketsRoute,
  path: 'create',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageBucketDetailsRoute = createRoute({
  getParentRoute: () => objectStorageBucketsRoute,
  path: '$regionId/$bucketName/details',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageAccessKeysLandingRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'access-keys',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageAccessKeyCreateRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'access-keys/create',
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageAccessKeyEditRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'access-keys/$accessKeyId/edit',
  parseParams: (params) => ({
    accessKeyId: Number(params.accessKeyId),
  }),
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageAccessKeyPermissionsRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'access-keys/$accessKeyId/permissions',
  parseParams: (params) => ({
    accessKeyId: Number(params.accessKeyId),
  }),
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageAccessKeyHostnamesRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'access-keys/$accessKeyId/hostnames',
  parseParams: (params) => ({
    accessKeyId: Number(params.accessKeyId),
  }),
}).lazy(() =>
  import('src/features/ObjectStorage/objectStorageLandingLazyRoute').then(
    (m) => m.objectStorageLandingLazyRoute
  )
);

const objectStorageBucketDetailRoute = createRoute({
  getParentRoute: () => objectStorageRoute,
  path: 'buckets/$regionId/$bucketName',
  validateSearch: (search: ObjectStorageDetailSearchParams) => search,
}).lazy(() =>
  import(
    'src/features/ObjectStorage/Buckets/BucketDetails/bucketDetailsPageLazyRoute'
  ).then((m) => m.bucketDetailsPageLazyRoute)
);

const objectStorageBucketDetailObjectsRoute = createRoute({
  getParentRoute: () => objectStorageBucketDetailRoute,
  path: 'objects',
}).lazy(() =>
  import(
    'src/features/ObjectStorage/Buckets/BucketDetails/bucketDetailsPageLazyRoute'
  ).then((m) => m.bucketDetailsPageLazyRoute)
);

const objectStorageBucketDetailAccessRoute = createRoute({
  getParentRoute: () => objectStorageBucketDetailRoute,
  path: 'access',
}).lazy(() =>
  import(
    'src/features/ObjectStorage/Buckets/BucketDetails/bucketDetailsPageLazyRoute'
  ).then((m) => m.bucketDetailsPageLazyRoute)
);

const objectStorageBucketSSLRoute = createRoute({
  getParentRoute: () => objectStorageBucketDetailRoute,
  path: 'ssl',
}).lazy(() =>
  import(
    'src/features/ObjectStorage/Buckets/BucketDetails/bucketDetailsPageLazyRoute'
  ).then((m) => m.bucketDetailsPageLazyRoute)
);

const objectStorageBucketMetricsRoute = createRoute({
  getParentRoute: () => objectStorageBucketDetailRoute,
  path: 'metrics',
}).lazy(() =>
  import(
    'src/features/ObjectStorage/Buckets/BucketDetails/bucketDetailsPageLazyRoute'
  ).then((m) => m.bucketDetailsPageLazyRoute)
);

export const objectStorageRouteTree = objectStorageRoute.addChildren([
  objectStorageIndexRoute.addChildren([
    objectStorageSummaryLandingRoute.addChildren([
      objectStorageSummaryCreateBucketRoute,
    ]),
    objectStorageBucketsRoute.addChildren([
      objectStorageBucketsLandingRoute,
      objectStorageBucketsCreateBucketRoute,
      objectStorageBucketDetailsRoute,
    ]),
    objectStorageAccessKeysLandingRoute,
    objectStorageAccessKeyCreateRoute,
    objectStorageAccessKeyEditRoute,
    objectStorageAccessKeyPermissionsRoute,
    objectStorageAccessKeyHostnamesRoute,
  ]),
  objectStorageBucketDetailRoute.addChildren([
    objectStorageBucketDetailObjectsRoute,
    objectStorageBucketDetailAccessRoute,
    objectStorageBucketSSLRoute,
    objectStorageBucketMetricsRoute,
  ]),
]);
