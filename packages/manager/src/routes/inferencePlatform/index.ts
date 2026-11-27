import { inferenceQueries } from '@linode/queries';
import { createRoute, redirect } from '@tanstack/react-router';

import {
  ENGAGEMENT_API_KEYS_PARAMS,
  ENGAGEMENT_USAGE_REQUEST,
} from 'src/features/InferencePlatform/hooks/useHasInferenceEngagement';

import { rootRoute } from '../root';
import { InferencePlatformRoute } from './InferencePlatformRoute';

const inferencePlatformRoute = createRoute({
  component: InferencePlatformRoute,
  getParentRoute: () => rootRoute,
  path: 'inference-platform',
});

const inferencePlatformIndexRoute = createRoute({
  beforeLoad: async () => {
    throw redirect({ to: '/inference-platform/dashboard' });
  },
  getParentRoute: () => inferencePlatformRoute,
  path: '/',
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

const inferencePlatformDashboardRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  // Warm the engagement-gate queries during navigation so the Token Usage
  // chart's visibility resolves sooner (shortens the skeleton on the Dashboard).
  loader: ({ context }) => {
    // Fire-and-forget prefetch; don't block navigation on these requests.
    context.queryClient
      .prefetchQuery(inferenceQueries.apiKeys(ENGAGEMENT_API_KEYS_PARAMS))
      .catch(() => undefined);
    context.queryClient
      .prefetchQuery(inferenceQueries.usage(ENGAGEMENT_USAGE_REQUEST))
      .catch(() => undefined);
  },
  path: 'dashboard',
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

const inferencePlatformInferenceHubRoute = createRoute({
  beforeLoad: async () => {
    throw redirect({ to: '/inference-platform/dashboard' });
  },
  getParentRoute: () => inferencePlatformRoute,
  path: 'inference-hub',
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

export interface ModelPlaygroundSearch {
  model?: string;
}

const inferencePlatformModelPlaygroundRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  path: 'model-playground',
  validateSearch: (search: ModelPlaygroundSearch) => search,
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

const inferencePlatformApiKeyManagementRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  path: 'api-key-management',
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

const inferencePlatformModelLibraryRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  path: 'model-library',
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

const inferencePlatformModelDetailsRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  path: 'model-library/$modelId',
}).lazy(() =>
  import(
    'src/features/InferencePlatform/ModelDetails/modelDetailsLazyRoute'
  ).then((m) => m.modelDetailsLazyRoute)
);

export interface MetricsSearch {
  view?: 'cost';
}

const inferencePlatformMetricsRoute = createRoute({
  getParentRoute: () => inferencePlatformRoute,
  path: 'metrics',
  validateSearch: (search: MetricsSearch) => search,
}).lazy(() =>
  import('src/features/InferencePlatform/inferencePlatformLazyRoute').then(
    (m) => m.inferencePlatformLazyRoute
  )
);

// Keeps old /usage links working.
const inferencePlatformUsageRedirectRoute = createRoute({
  beforeLoad: ({ search }) => {
    throw redirect({ search, to: '/inference-platform/metrics' });
  },
  getParentRoute: () => inferencePlatformRoute,
  path: 'usage',
  validateSearch: (search: MetricsSearch) => search,
});

export const inferencePlatformRouteTree = inferencePlatformRoute.addChildren([
  inferencePlatformIndexRoute,
  inferencePlatformDashboardRoute,
  inferencePlatformInferenceHubRoute,
  inferencePlatformModelLibraryRoute,
  inferencePlatformModelDetailsRoute,
  inferencePlatformModelPlaygroundRoute,
  inferencePlatformApiKeyManagementRoute,
  inferencePlatformMetricsRoute,
  inferencePlatformUsageRedirectRoute,
]);
