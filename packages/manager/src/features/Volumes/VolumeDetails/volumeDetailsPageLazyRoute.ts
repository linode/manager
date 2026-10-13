import { createLazyRoute } from '@tanstack/react-router';

import { VolumeDetailsPage } from './VolumeDetailsPage';

export const volumeDetailsPageLazyRoute = createLazyRoute('/volumes/$volumeId')(
  {
    component: VolumeDetailsPage,
  }
);
