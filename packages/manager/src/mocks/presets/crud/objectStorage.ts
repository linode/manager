import {
  getObjectStorageBucketAccess,
  getObjectStorageBuckets,
  getObjectStorageEndpoints,
  getObjectStorageRegions,
} from 'src/mocks/presets/crud/handlers/objectStorage';

import type { MockPresetCrud } from 'src/mocks/types';

export const objectStorageCrudPreset: MockPresetCrud = {
  group: { id: 'Object Storage' },
  handlers: [
    getObjectStorageRegions,
    getObjectStorageEndpoints,
    getObjectStorageBuckets,
    getObjectStorageBucketAccess,
  ],
  id: 'objectstorage:crud',
  label: 'ObjectStorage CRUD',
};
