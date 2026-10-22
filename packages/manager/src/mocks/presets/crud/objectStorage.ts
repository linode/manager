import { getObjectStorageRegions } from 'src/mocks/presets/crud/handlers/objectStorage';

import type { MockPresetCrud } from 'src/mocks/types';

export const objectStorageCrudPreset: MockPresetCrud = {
  group: { id: 'Object Storage' },
  handlers: [getObjectStorageRegions],
  id: 'objectstorage:crud',
  label: 'ObjectStorage CRUD',
};
