import {
  CreateBucketSchema,
  UpdateBucketAccessSchema,
  UploadCertificateSchema,
} from '@linode/validation/lib/buckets.schema';

import { API_ROOT, BETA_API_ROOT } from '../constants';
import Request, {
  setData,
  setMethod,
  setParams,
  setURL,
  setXFilter,
} from '../request';

import type {
  Filter,
  ResourcePage as Page,
  Params,
  RequestOptions,
} from '../types';
import type {
  CreateObjectStorageBucketPayload,
  CreateObjectStorageBucketSSLPayload,
  DeleteObjectStorageBucketPayload,
  GetObjectStorageObjectListPayload,
  ObjectStorageBucket,
  ObjectStorageBucketAccess,
  ObjectStorageBucketSSL,
  ObjectStorageEndpoint,
  ObjectStorageObjectList,
  ObjectStorageRegion,
  UpdateObjectStorageBucketAccessPayload,
} from './types';

/**
 * getBucket
 *
 * Get one Object Storage Bucket.
 */
export const getBucket = (regionId: string, bucketName: string) =>
  Request<ObjectStorageBucket>(
    setMethod('GET'),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}`,
    ),
  );

/**
 * getBuckets
 *
 * Gets a list of a user's Object Storage Buckets.
 */
export const getBuckets = (params?: Params, filters?: Filter) =>
  Request<Page<ObjectStorageBucket>>(
    setMethod('GET'),
    setParams(params),
    setXFilter(filters),
    setURL(`${API_ROOT}/object-storage/buckets`),
  );

/**
 * getBucketsInRegion
 *
 * Gets a list of a user's Object Storage Buckets in the specified region.
 */
export const getBucketsInRegion = (
  regionId: string,
  params?: Params,
  filters?: Filter,
) =>
  Request<Page<ObjectStorageBucket>>(
    setMethod('GET'),
    setParams(params),
    setXFilter(filters),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(regionId)}`,
    ),
  );

/**
 * createBucket
 *
 * Creates a new Bucket on your account.
 *
 * @param data { CreateObjectStorageBucketPayload } The bucket create request object.
 *
 */
export const createBucket = (data: CreateObjectStorageBucketPayload) =>
  Request<ObjectStorageBucket>(
    setURL(`${API_ROOT}/object-storage/buckets`),
    setMethod('POST'),
    setData(data, CreateBucketSchema),
  );

/**
 * deleteBucket
 *
 * Removes a Bucket from your account.
 *
 * NOTE: Attempting to delete a non-empty bucket will result in an error.
 */
export const deleteBucket = ({
  regionId,
  bucketName,
}: DeleteObjectStorageBucketPayload) =>
  Request<ObjectStorageBucket>(
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}`,
    ),
    setMethod('DELETE'),
  );

/**
 * Returns a list of Objects in a given Bucket.
 */
export const getObjectList = ({
  regionId,
  bucketName,
  params,
}: GetObjectStorageObjectListPayload) =>
  Request<ObjectStorageObjectList>(
    setMethod('GET'),
    setParams(params),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/object-list`,
    ),
  );

/**
 * uploadSSLCert
 */
export const uploadSSLCert = (
  regionId: string,
  bucketName: string,
  data: CreateObjectStorageBucketSSLPayload,
) =>
  Request<ObjectStorageBucketSSL>(
    setMethod('POST'),
    setData(data, UploadCertificateSchema),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/ssl`,
    ),
  );

/**
 * getSSLCert
 *
 * Returns { ssl: true } if there is an SSL certificate available for
 * the specified bucket, { ssl: false } otherwise.
 */
export const getSSLCert = (regionId: string, bucketName: string) =>
  Request<ObjectStorageBucketSSL>(
    setMethod('GET'),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/ssl`,
    ),
  );

/**
 * deleteSSLCert
 *
 * Removes any SSL cert associated with the specified bucket. Certs are
 * removed automatically when a bucket is deleted; this endpoint is only
 * for removing certs without altering the bucket.
 */
export const deleteSSLCert = (regionId: string, bucketName: string) =>
  Request<{}>(
    setMethod('DELETE'),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/ssl`,
    ),
  );

/**
 * getBucketAccess
 *
 * Returns access information (ACL, CORS) for a given Bucket.
 */
export const getBucketAccess = (regionId: string, bucketName: string) =>
  Request<ObjectStorageBucketAccess>(
    setMethod('GET'),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/access`,
    ),
  );

/**
 * updateBucketAccess
 *
 * Updates access information (ACL, CORS) for a given Bucket.
 */
export const updateBucketAccess = (
  regionId: string,
  bucketName: string,
  params: UpdateObjectStorageBucketAccessPayload,
) =>
  Request<{}>(
    setMethod('PUT'),
    setURL(
      `${API_ROOT}/object-storage/buckets/${encodeURIComponent(
        regionId,
      )}/${encodeURIComponent(bucketName)}/access`,
    ),
    setData(params, UpdateBucketAccessSchema),
  );

/**
 * getObjectStorageRegions
 *
 * Returns a list of Object Storage Regions.
 */
export const getObjectStorageRegions = ({ filter, params }: RequestOptions) =>
  Request<Page<ObjectStorageRegion>>(
    setMethod('GET'),
    setURL(`${BETA_API_ROOT}/object-storage/regions`),
    setParams(params),
    setXFilter(filter),
  );

/**
 * getObjectStorageEndpoints
 *
 * Returns a list of Object Storage Endpoints.
 */
export const getObjectStorageEndpoints = ({ filter, params }: RequestOptions) =>
  Request<Page<ObjectStorageEndpoint>>(
    setMethod('GET'),
    setURL(`${API_ROOT}/object-storage/endpoints`),
    setParams(params),
    setXFilter(filter),
  );
