import type { Tab } from 'src/hooks/useTabs';

/**
 * Shared top-level Inference Platform tabs.
 *
 * Consumed by both `InferencePlatform` and the nested `ModelDetails` route so
 * the two tab bars stay in sync. Required for navigation — `useTabs` derives
 * the active index from these entries.
 */
export const INFERENCE_PLATFORM_TABS: Tab[] = [
  {
    pendoId: 'inference-nav-to-page-dashboard',
    title: 'Serverless',
    to: '/inference-platform/dashboard',
  },
  {
    pendoId: 'inference-nav-to-page-model-library',
    title: 'Model Library',
    to: '/inference-platform/model-library',
  },
  {
    pendoId: 'inference-nav-to-page-model-playground',
    title: 'Model Playground',
    to: '/inference-platform/model-playground',
  },
  {
    pendoId: 'inference-nav-to-page-api-keys',
    title: 'Inference API Keys',
    to: '/inference-platform/api-key-management',
  },
  {
    // Keeps the pre-rename Pendo ID so existing Pendo analytics stay continuous.
    pendoId: 'inference-nav-to-page-usage',
    title: 'Metrics',
    to: '/inference-platform/metrics',
  },
];
