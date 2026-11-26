import {
  createApiKey,
  createChatCompletion,
  deleteApiKey,
  getApiKey,
  getApiKeyEntityPermissions,
  getApiKeys,
  getApiKeysEmpty,
  getInferenceQuotaUsage,
  getModelDetail,
  getModels,
  getQuotaDetail,
  getQuotas,
  getQuotaUsage,
  getUsage,
  getUsageCreditsSummary,
  getUsageEmpty,
  revokeApiKey,
  updateApiKey,
} from 'src/mocks/presets/crud/handlers/inferencePlatform';

import type { MockPresetExtra } from 'src/mocks/types';

export const inferencePlatformChatPreset: MockPresetExtra = {
  desc: 'Mocks the inference platform chat completions endpoint.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [createChatCompletion],
  id: 'inferencePlatform:chat-completions',
  label: 'Chat Completions',
};

export const inferencePlatformApiKeysPreset: MockPresetExtra = {
  desc: 'Mocks API keys with no access, viewer, contributor, and admin entity permissions. Use a restricted profile and enable inferenceApiKeyEntityPermissions to exercise per-key differences. Unrestricted profiles receive full entity access after a successful check.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [
    getApiKeyEntityPermissions,
    getApiKeys,
    getApiKey,
    createApiKey,
    updateApiKey,
    revokeApiKey,
    deleteApiKey,
  ],
  id: 'inferencePlatform:api-keys',
  label: 'API Keys',
};

export const inferencePlatformModelsPreset: MockPresetExtra = {
  desc: 'Mocks the inference platform models endpoint for the Model Library.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [getModels, getModelDetail],
  id: 'inferencePlatform:models',
  label: 'Model Library',
};

export const inferencePlatformUsagePreset: MockPresetExtra = {
  desc: 'Mocks the inference platform usage endpoint.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [
    getUsage,
    getUsageCreditsSummary,
    getQuotas,
    getQuotaDetail,
    getQuotaUsage,
    getInferenceQuotaUsage,
  ],
  id: 'inferencePlatform:usage',
  label: 'Usage',
};

export const inferencePlatformTokenLimitsPreset: MockPresetExtra = {
  desc: 'Mocks the inference platform usage credits endpoint.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [getUsageCreditsSummary],
  id: 'inferencePlatform:token-limits',
  label: 'Usage Credits',
};

export const inferencePlatformNewCustomerPreset: MockPresetExtra = {
  desc: 'Simulates a brand-new customer: no API keys and no usage, so the Dashboard Token Usage chart is hidden. Enable instead of the API Keys / Usage presets.',
  group: {
    id: 'Inference Platform',
    type: 'checkbox',
  },
  handlers: [getApiKeysEmpty, getUsageEmpty],
  id: 'inferencePlatform:new-customer',
  label: 'New Customer (no keys/usage)',
};

// Keep the old export for backward compatibility
export const inferencePlatformPreset = inferencePlatformChatPreset;
