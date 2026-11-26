import { OBJECT_STORAGE_DELIMITER } from 'src/constants';

import type {
  AccountSettings,
  ObjectStorageBucket,
  ObjectStorageEndpointTypes,
} from '@linode/api-v4';
import type {
  ObjectStorageEndpoint,
  ObjectStorageObject,
} from '@linode/api-v4';
import type { FormikProps } from 'formik';

export const generateObjectUrl = (hostname: string, objectName: string) => {
  return `https://${hostname}/${encodeURI(objectName)}`;
};

// Objects ending with a / and having a size of 0 are often used to represent
// "folders".
export const isEmptyObjectForFolder = (object: ObjectStorageObject) =>
  object.name.endsWith('/') && object.size === 0;

// If an Object does not have an etag, last_modified, owner, or size, it can
// be considered a "folder".
export const isFolder = (object: ObjectStorageObject) =>
  !object.etag && !object.last_modified && !object.owner && !object.size;

/**
 * Returns the basename of the given path.
 *
 * @example
 * basename('my-path/folder/test.txt') // test.txt
 */
export const basename = (
  path: string,
  delimiter = OBJECT_STORAGE_DELIMITER
): string => {
  const idx = path.lastIndexOf(delimiter);

  // If the delimiter is not found in the string, there's nothing to do.
  if (idx === -1) {
    return path;
  }

  return path.substr(idx + 1);
};

export interface ACLType {
  label: string;
  value: string;
}

export interface ExtendedObject extends ObjectStorageObject {
  _displayName: string;
  _isFolder: boolean;
  _shouldDisplayObject: boolean;
}

export const extendObject = (
  object: ObjectStorageObject,
  prefix: string
): ExtendedObject => {
  const _isFolder = isFolder(object);

  // In many cases, we don't want to display the entire object name, since
  // it could include a path, like "my-folder/another-folder/file.txt". We only
  // want the basename (the part after the last slash). If the object ends with
  // a slash (i.e. the object is a folder), get the basename, ignoring the
  // trailing slash.
  const _displayName = displayName(object.name);

  return {
    ...object,
    _displayName,
    _isFolder,
    // since it will also be "my-folder/".
    _shouldDisplayObject: object.name !== prefix,
  };
};

export const prefixArrayToString = (prefixArray: string[], cutoff: number) => {
  if (prefixArray.length === 0) {
    return '';
  }

  if (cutoff > prefixArray.length - 1) {
    cutoff = prefixArray.length - 1;
  }

  const prefixSlice = prefixArray.slice(0, cutoff + 1).join('/');
  return prefixSlice + '/';
};

export const displayName = (objectName: string) => {
  return objectName.endsWith('/')
    ? basename(objectName.substr(0, objectName.length - 1))
    : basename(objectName);
};

// Given a prefix and an object name, determine table update action to take once
// the upload is successful.
export const tableUpdateAction = (
  currentPrefix: string,
  objectName: string
): null | { name: string; type: 'FILE' | 'FOLDER' } => {
  if (objectName.startsWith(currentPrefix) || currentPrefix === '') {
    // If the prefix matches the beginning of the objectName, we "subtract" it
    // from the objectName, and make decisions based on that.

    // Example: if the current prefix is 'my-folder/' and the objectName is
    // 'my-folder/my-file.txt', we just need to look at 'my-file.txt'.
    const delta = objectName.slice(currentPrefix.length);

    if (isFile(delta)) {
      return { name: delta, type: 'FILE' };
    } else {
      return { name: firstSubfolder(delta), type: 'FOLDER' };
    }
  }
  return null;
};

export const isFile = (path: string) => path.split('/').length < 2;

export const firstSubfolder = (path: string) => path.split('/')[0];

export const confirmObjectStorage = async <T extends {}>(
  object_storage: AccountSettings['object_storage'],
  formikProps: FormikProps<T>,
  openConfirmationDialog: () => void
): Promise<void> => {
  if (object_storage !== 'disabled') {
    formikProps.handleSubmit();
    return;
  }
  // But first, manually validate the form.
  const validationErrors = await formikProps.validateForm();
  if (Object.keys(validationErrors).length > 0) {
    // Set `touched` and `error` for each field with an error.
    // Setting `touched` is necessary because we only display errors
    // on fields that have been touched (handleSubmit() does this
    // implicitly).
    Object.keys(validationErrors).forEach((key) => {
      formikProps.setFieldTouched(
        key,
        Boolean(validationErrors[key as keyof T])
      );
      formikProps.setFieldError(
        key,
        validationErrors[key as keyof T] as string
      );
    });
  } else {
    openConfirmationDialog();
  }
};

export const getACLOptions = (
  entityType: 'bucket' | 'object',
  endpointType?: ObjectStorageEndpointTypes
): ACLType[] => {
  const options: ACLType[] = [{ label: 'Private', value: 'private' }];

  if (endpointType && endpointType !== 'IA0') {
    options.push({ label: 'Authenticated Read', value: 'authenticated-read' });
  }

  options.push({ label: 'Public Read', value: 'public-read' });

  if (entityType === 'bucket' && endpointType !== 'IA0') {
    options.push({ label: 'Public Read/Write', value: 'public-read-write' });
  }

  return options;
};

export const objectACLHelperText: Record<string, string> = {
  'authenticated-read': 'Authenticated Read ACL',
  custom: 'Custom ACL',
  private: 'Private ACL',
  'public-read': 'Public Read ACL',
  'public-read-write': 'Public Read/Write ACL',
};

/**
 * For OBJ Gen2 users, filter regions based on available Object Storage endpoints.
 * Otherwise, we return the regions as is.
 */
export const filterRegionsByEndpoints = <T extends { id: string }>(
  regions: T[] | undefined,
  objecStorageEndpoints: ObjectStorageEndpoint[] | undefined
): T[] => {
  if (!regions) {
    return [];
  }

  if (!objecStorageEndpoints) {
    return regions;
  }

  const endpointRegions = new Set(
    objecStorageEndpoints.map((endpoint) => endpoint.region)
  );

  return regions.filter((region) => endpointRegions.has(region.id));
};

export function getRequiredObjectStorageRegionIds(
  endpoints: ObjectStorageEndpoint[] | undefined,
  regionIdsFilter: null | Set<string> | undefined,
  endpointsFilter: null | Set<string> | undefined
): Set<string> | undefined {
  if (
    regionIdsFilter === undefined ||
    endpointsFilter === undefined ||
    endpoints === undefined
  ) {
    return undefined;
  }

  return new Set(
    endpoints
      .filter((endpoint) => {
        const matchesRegion =
          regionIdsFilter === null || regionIdsFilter.has(endpoint.region);
        const matchesEndpoint =
          endpointsFilter === null ||
          endpointsFilter.has(endpoint.s3_endpoint!);
        return matchesRegion && matchesEndpoint;
      })
      .map((endpoint) => endpoint.region)
  );
}

export const filterBucketsByEndpoints = (
  buckets: ObjectStorageBucket[] | undefined,
  endpointsFilter: null | Set<string> | undefined
) =>
  (buckets ?? []).filter(
    (bucket) =>
      endpointsFilter === null || endpointsFilter?.has(bucket.s3_endpoint)
  );

export const parseCsvSet = (value?: string): null | Set<string> =>
  value ? new Set(value.split(',').filter(Boolean)) : null;

export const toSortedCsv = (set: null | Set<string>): string | undefined =>
  set ? Array.from(set).sort().join(',') : undefined;

export const matchesFilter = (
  filterSet: null | Set<string>,
  value: null | string | undefined
): boolean => filterSet === null || (value ? filterSet.has(value) : false);

export const filterSet = (
  set: null | Set<string>,
  allowed: Set<string>
): null | Set<string> => {
  if (!set) {
    return null;
  }

  const next = new Set<string>();
  set.forEach((v) => {
    if (allowed.has(v)) {
      next.add(v);
    }
  });

  return next.size > 0 ? next : null;
};

export const toStringSet = <T>(
  values: Iterable<T>,
  map: (value: T) => string
) => new Set<string>(Array.from(values, map));

export const getEndpointLabel = (
  endpointType: ObjectStorageEndpointTypes,
  s3Endpoint?: null | string
): string => {
  let typeLabel: string;

  switch (endpointType) {
    case 'E0':
      typeLabel = 'Legacy';
      break;
    case 'E1':
    case 'E2':
    case 'E3':
      typeLabel = 'Standard';
      break;
    case 'IA0':
      typeLabel = 'Infrequent Access';
      break;
  }

  const hostname = s3Endpoint ? ` ${s3Endpoint}` : '';

  return `${typeLabel} (${endpointType})${hostname}`;
};
