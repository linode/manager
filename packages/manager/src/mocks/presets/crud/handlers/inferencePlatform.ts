import { http } from 'msw';

import {
  makePaginatedResponse,
  makeResponse,
} from 'src/mocks/utilities/response';

import {
  mockInferenceApiKeyPermissionCases,
  mockInferenceEntityAdminPermissions,
} from './mockInferenceApiKeyPermissions';
import { getInferenceParameters, mockModels } from './mockInferenceModels';

import type {
  ApiKey,
  ApiKeyType,
  ChatResponseBody,
  InferenceModel,
  InferenceQuota,
  InferenceQuotaUsage,
  InferenceUsage,
  InferenceUsageCredits,
  InferenceUsageTimeSeries,
} from '@linode/api-v4';
import type { StrictResponse } from 'msw';
import type { MockState } from 'src/mocks/types';

// Mock API Keys data
// Note: The `key` field is always '[REDACTED]' after creation.
// The full key is only returned on POST (create) requests.
const mockApiKeys: ApiKey[] = [
  ...mockInferenceApiKeyPermissionCases.map(({ apiKey }) => apiKey),
  {
    id: 1,
    key: '[REDACTED]',
    key_prefix: 'sk_aka_7x8K9mNp',
    key_type: 'user',
    label: 'Production Inference Key',
    allowed_models: ['qwen3-8b', 'qwen3-4b'],
    status: 'active',
    created: '2026-04-08T10:30:00Z',
    updated: '2026-04-10T10:30:00Z',
    description: 'API key for production inference workloads',
    expiry: '2026-07-07T10:30:00Z',
    last_used: '2026-05-14T10:30:00Z',
    usage_24h: [3, 5, 2, 6, 4, 7, 3, 5, 4, 6, 5, 4],
  },
  {
    id: 2,
    key: '[REDACTED]',
    key_prefix: 'sk-aka-9pQ2rS',
    key_type: 'user',
    label: 'Dev Team Key',
    allowed_models: ['qwen3-embedding-4b', 'gemma-4-26b-a4b-it', 'qwen3-8b'],
    status: 'active',
    created: '2026-02-15T10:30:00Z',
    updated: '2026-02-20T10:30:00Z',
    description: 'Development and testing key for the ML team',
    expiry: '2026-08-15T10:30:00Z',
    last_used: '2026-05-14T10:28:00Z',
    usage_24h: [2, 4, 3, 5, 6, 4, 5, 3, 4, 5, 6, 4],
  },
  {
    id: 3,
    key: '[REDACTED]',
    key_prefix: 'sk-aka-3vWxYz',
    key_type: 'playground',
    allowed_models: ['gemma-4-26b-a4b-it'],
    status: 'expired',
    created: '2025-12-01T08:00:00Z',
    updated: '2026-12-20T10:30:00Z',
    description: 'Legacy key - migrated to new system',
    expiry: '2026-04-01T08:00:00Z',
    label: 'Legacy API Key',
    last_used: null,
    usage_24h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 4,
    key: '[REDACTED]',
    key_prefix: 'sk-aka-5kLmNo',
    key_type: 'user',
    allowed_models: ['*'],
    status: 'active',
    created: '2026-03-10T08:00:00Z',
    updated: '2026-04-20T10:30:00Z',
    description: 'Staging environment testing',
    expiry: '2026-09-10T08:00:00Z',
    label: 'Staging Key',
    last_used: '2026-05-13T15:45:00Z',
    usage_24h: [1, 2, 1, 3, 2, 1, 2, 1, 0, 0, 0, 0],
  },
  {
    id: 5,
    key: '[REDACTED]',
    key_prefix: 'sk-aka-8rTuVw',
    key_type: 'user',
    allowed_models: ['qwen3-8b'],
    status: 'revoked',
    created: '2026-01-20T14:00:00Z',
    updated: '2026-04-20T10:30:00Z',
    description: 'Old testing key - access revoked',
    expiry: '2027-01-20T14:00:00Z',
    label: 'Revoked Test Key',
    last_used: '2026-03-15T09:20:00Z',
    usage_24h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  // Generate 150 additional keys for pagination testing
  ...Array.from({ length: 100 }, (_, i) => {
    const id = 6 + i;
    const statuses: Array<'active' | 'expired' | 'revoked'> = [
      'active',
      'active',
      'active',
      'expired',
      'revoked',
    ];
    const keyTypes: ApiKeyType[] = ['user', 'user', 'user', 'playground'];
    const models = [
      ['qwen3-8b'],
      ['qwen3-4b', 'qwen3-8b'],
      ['*'],
      ['gemma-4-26b-a4b-it'],
      ['qwen3-embedding-4b'],
    ];
    const descriptions = [
      'Auto-generated test key for pagination testing',
      'Development key for ML experiments',
      'Production workload key',
      'Staging environment key',
      'Testing and QA key',
    ];

    return {
      id,
      key: '[REDACTED]',
      key_prefix: `sk-aka-${String(id).padStart(4, '0')}`,
      key_type: keyTypes[i % keyTypes.length],
      label: `Test API Key ${id}`,
      allowed_models: models[i % models.length],
      status: statuses[i % statuses.length],
      created: new Date(
        Date.now() - (100 - i) * 24 * 60 * 60 * 1000
      ).toISOString(),
      updated: new Date(
        Date.now() - (50 - (i % 50)) * 24 * 60 * 60 * 1000
      ).toISOString(),
      description: descriptions[i % descriptions.length],
      expiry: new Date(
        Date.now() + (i % 2 === 0 ? 90 : 180) * 24 * 60 * 60 * 1000
      ).toISOString(),
      last_used:
        i % 3 === 0
          ? null
          : new Date(Date.now() - i * 60 * 60 * 1000).toISOString(),
      usage_24h: Array.from({ length: 12 }, () =>
        Math.floor(Math.random() * 10)
      ),
    } as ApiKey;
  }),
];

// Canned markdown response returned by the mock inference endpoint.
const CANNED_RESPONSE_CONTENT = `Serverless inference is a great choice for **variable or bursty workloads**. Here's a quick breakdown:

### When it works well
- **Low to moderate traffic** — you only pay for what you use
- **Spiky usage patterns** — scales to zero between requests
- **Rapid prototyping** — no GPU cluster to provision or manage

### Example: calling a model endpoint

\`\`\`ts
const response = await fetch('https://api.inference.example.com/v1/chat', {
  method: 'POST',
  headers: { Authorization: \`Bearer \${API_KEY}\` },
  body: JSON.stringify({ model: 'gemma-4-31b', messages }),
});
\`\`\`

### Trade-offs to consider
| Factor | Serverless | Dedicated |
|---|---|---|
| Cold start | ~1–3s | None |
| Cost at scale | Higher | Lower |
| Ops overhead | None | High |`;

export const createChatCompletion = (_mockState: MockState) => [
  http.post(
    '*/chat/completions',
    async ({ request }): Promise<StrictResponse<ChatResponseBody>> => {
      const body = (await request.json()) as {
        messages: {
          content:
            | (
                | { image_url: { url: string }; type: 'image_url' }
                | { text: string; type: 'text' }
              )[]
            | string;
          role: string;
        }[];
      };
      const content = [...body.messages]
        .reverse()
        .find((message) => message.role === 'user')?.content;
      const text =
        typeof content === 'string'
          ? content
          : (content ?? [])
              .flatMap((part) => (part.type === 'text' ? [part.text] : []))
              .join('\n');
      const imageCount =
        typeof content === 'string'
          ? 0
          : (content ?? []).filter((part) => part.type === 'image_url').length;
      const promptSummary = text.trim()
        ? `Your prompt: ${text}`
        : 'No text prompt was provided. A live image-capable model could answer questions about the attached images.';
      const attachmentLabel = imageCount === 1 ? 'attachment' : 'attachments';
      const responseContent = imageCount
        ? `**Simulated image response:** Received ${imageCount} image ${attachmentLabel}. This mock does not analyze image contents.\n\n${promptSummary}`
        : CANNED_RESPONSE_CONTENT;
      await new Promise((resolve) => setTimeout(resolve, 3000));
      const now = Math.floor(Date.now() / 1000);

      return makeResponse({
        choices: [
          {
            finish_reason: 'stop',
            index: 0,
            message: {
              content: responseContent,
              role: 'assistant',
            },
          },
        ],
        created: now,
        id: `mock-${now}`,
        model: 'gemma-4-31b',
        object: 'chat.completion',
        provider: 'google',
      });
    }
  ),
];

/**
 * GET /v4beta/inference/models
 * Returns the list of available models.
 */
export const getModels = (_mockState: MockState) => [
  http.get('*/v4beta/inference/models', async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    return makeResponse({
      data: mockModels,
    });
  }),
];

/**
 * GET /v4beta/inference/models/:modelId/details
 * Returns a single model with `inference_parameters` (used by the playground
 * options sidebar to render dynamic controls).
 */
export const getModelDetail = (_mockState: MockState) => [
  http.get('*/v4beta/inference/models/:modelId/details', async ({ params }) => {
    const model = mockModels.find((entry) => entry.id === params.modelId);

    if (!model) {
      return new Response(null, { status: 404 });
    }

    const details: InferenceModel = {
      ...model,
      inference_parameters: getInferenceParameters(model.id),
    };

    return makeResponse(details);
  }),
];

/**
 * GET /v4beta/inference/usage/limits
 * Returns the current credits (max, used) for the account.
 * The UI derives `percent_used` from `used_credits / max_credits`.
 */
export const getUsageCreditsSummary = (_mockState: MockState) => [
  http.get('*/v4beta/inference/usage/limits', async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    // Randomize between 100M and 500M max credits, in 50M increments.
    const maxCreditsMillions = 100 + Math.floor(Math.random() * 9) * 50;
    // Used credits: between 5% and 95% of max, rounded to 0.01M precision.
    const usedRatio = Math.random() * 0.9 + 0.05;
    const usedCreditsMillions =
      Math.round(maxCreditsMillions * usedRatio * 100) / 100;

    const credits: InferenceUsageCredits = {
      max_credits: maxCreditsMillions * 1_000_000,
      used_credits: usedCreditsMillions * 1_000_000,
    };

    return makeResponse(credits);
  }),
];

const mockQuotas: InferenceQuota[] = [
  {
    description: 'Current total limits quota per account',
    has_usage: true,
    id: 'inference-limits-total',
    limit: 51200,
    name: 'Total Inference Quota',
    resource_metric: 'inference unit',
    type: 'total',
  },
  {
    description: 'Current input tokens quota per account',
    has_usage: true,
    id: 'inference-limits-input',
    limit: 1024000,
    name: 'Input Tokens Quota',
    resource_metric: 'tokens',
    type: 'input',
  },
  {
    description: 'Current requests quota per account',
    has_usage: false,
    id: 'inference-limits-requests',
    limit: 10000,
    name: 'Requests Quota',
    resource_metric: 'request',
    type: 'requests',
  },
];

/**
 * GET /v4beta/inference/quotas
 * Returns a paginated list of inference quotas.
 */
export const getQuotas = (_mockState: MockState) => [
  http.get('*/v4beta/inference/quotas', async ({ request }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    if (!mockQuotas.length) {
      // Per API spec, no quotas returns a 404 with an error payload so the
      // request client correctly treats this as an error state rather than
      // a successful response containing an `errors` array as data.
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    return makePaginatedResponse({
      data: mockQuotas,
      request,
    });
  }),
];

/**
 * GET /v4beta/inference/quotas/:quotaId
 * Returns the details for a single inference quota.
 */
export const getQuotaDetail = (_mockState: MockState) => [
  http.get('*/v4beta/inference/quotas/:quotaId', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    const quota = mockQuotas.find((q) => q.id === params.quotaId);

    if (!quota) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    return makeResponse(quota);
  }),
];

/**
 * GET /v4beta/inference/quotas/:quotaId/usage
 * Returns the current usage against a single inference quota.
 */
export const getQuotaUsage = (_mockState: MockState) => [
  http.get('*/v4beta/inference/quotas/:quotaId/usage', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    const quota = mockQuotas.find((q) => q.id === params.quotaId);

    if (!quota) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    // Use a deterministic 25% of the limit for the mocked usage value.
    const usage: InferenceQuotaUsage = {
      limit: quota.limit,
      usage: Math.round(quota.limit * 0.25),
    };

    return makeResponse(usage);
  }),
];

/**
 * GET /v4beta/inference/quotas/:quotaId/usage
 * Mirrors `getQuotaUsage` above, but for the new quota usage
 * endpoint used when the `inferenceQuota` feature flag is enabled. The
 * `inference-limits-total` quota id is the account's overall inference unit
 * quota.
 */
export const getInferenceQuotaUsage = (_mockState: MockState) => [
  http.get('*/v4beta/inference/quotas/:quotaId/usage', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 200));

    const quotaId = params.quotaId;
    const quota = mockQuotas.find((q) => q.id === quotaId);

    if (!quota) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    // Use a deterministic 25% of the limit for the mocked usage value.
    const usage: InferenceQuotaUsage = {
      limit: quota.limit,
      usage: Math.round(quota.limit * 0.25),
    };

    return makeResponse(usage);
  }),
];

/**
 * GET /v4beta/iam/users/:username/permissions/inference_api_key/:keyId
 * Returns the mocked entity permissions assigned to an API key.
 */
export const getApiKeyEntityPermissions = (_mockState: MockState) => [
  http.get(
    '*/v4beta/iam/users/:username/permissions/inference_api_key/:keyId',
    ({ params }) => {
      const keyId = Number(params.keyId);
      if (!mockApiKeys.some((apiKey) => apiKey.id === keyId)) {
        return new Response(
          JSON.stringify({ errors: [{ reason: 'Not found' }] }),
          { status: 404 }
        );
      }

      const permissionCase = mockInferenceApiKeyPermissionCases.find(
        ({ apiKey }) => apiKey.id === keyId
      );
      return makeResponse(
        permissionCase?.permissions ?? mockInferenceEntityAdminPermissions
      );
    }
  ),
];

/**
 * GET /v4beta/inference/api-keys
 * Returns paginated list of API keys
 */
export const getApiKeys = (_mockState: MockState) => [
  http.get('*/v4beta/inference/api-keys', async ({ request }) => {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    return makePaginatedResponse({
      data: mockApiKeys,
      request,
    });
  }),
];

/**
 * GET /v4beta/inference/api-keys/:id
 * Returns a single API key
 */
export const getApiKey = (_mockState: MockState) => [
  http.get('*/v4beta/inference/api-keys/:id', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const keyId = Number(params.id);
    const apiKey = mockApiKeys.find((k) => k.id === keyId);

    if (!apiKey) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        {
          status: 404,
        }
      );
    }

    return makeResponse(apiKey);
  }),
];

/**
 * POST /v4beta/inference/api-keys
 * Creates a new API key
 */
export const createApiKey = (_mockState: MockState) => [
  http.post('*/v4beta/inference/api-keys', async ({ request }) => {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const payload = (await request.json()) as Record<string, unknown>;
    const label = (payload?.label as string) || 'New API Key';
    const description = (payload?.description as string) || '';

    // Check for duplicate label
    const existingKey = mockApiKeys.find((k) => k.label === label);
    if (existingKey) {
      return new Response(
        JSON.stringify({
          errors: [
            { field: 'label', reason: 'A key with this label already exists' },
          ],
        }),
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const keyPrefix = `sk-aka-${Math.random().toString(36).substring(2, 8)}`;
    const fullApiKey = `${keyPrefix}${Math.random().toString(36).substring(2, 20)}${Math.random().toString(36).substring(2, 20)}`;

    const keyType = (payload?.key_type as ApiKeyType) || 'user';

    // For playground keys, set a 15-minute expiry if not specified
    let expiry = (payload?.expiry as string) || null;
    if (keyType === 'playground' && !expiry) {
      const expiryDate = new Date(Date.now() + 15 * 60 * 1000);
      expiry = expiryDate.toISOString();
    }

    const newKey: ApiKey = {
      allowed_models: (payload?.allowed_models as string[]) || ['*'],
      created: now,
      description,
      expiry,
      id: Date.now(),
      key: '[REDACTED]', // Full key is only returned on creation response
      key_prefix: keyPrefix,
      key_type: keyType,
      label,
      last_used: null,
      status: 'active',
      updated: now,
      usage_24h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    };

    mockApiKeys.push(newKey);

    // Return the full key only on creation (subsequent requests return [REDACTED])
    return makeResponse({
      ...newKey,
      key: fullApiKey,
    });
  }),
];

/**
 * DELETE /v4beta/inference/api-keys/:id
 * Permanently deletes an API key
 */
export const deleteApiKey = (_mockState: MockState) => [
  http.delete('*/v4beta/inference/api-keys/:id', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const keyId = Number(params.id);
    const index = mockApiKeys.findIndex((k) => k.id === keyId);

    if (index === -1) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    // Remove the key from the list
    mockApiKeys.splice(index, 1);
    return new Response(null, { status: 204 });
  }),
];

/**
 * POST /v4beta/inference/api-keys/:id/revoke
 * Revokes an API key (sets status to 'revoked')
 */
export const revokeApiKey = (_mockState: MockState) => [
  http.post('*/v4beta/inference/api-keys/:id/revoke', async ({ params }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const keyId = Number(params.id);
    const index = mockApiKeys.findIndex((k) => k.id === keyId);

    if (index === -1) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    // Update status to revoked
    mockApiKeys[index] = {
      ...mockApiKeys[index],
      status: 'revoked',
      updated: new Date().toISOString(),
    };

    return makeResponse(mockApiKeys[index]);
  }),
];

/**
 * PUT /v4beta/inference/api-keys/:id
 * Updates an API key.
 * For playground keys: performs credential rotation with expiry reset.
 * For user keys: updates label/description/allowed_models.
 */
export const updateApiKey = (_mockState: MockState) => [
  http.put('*/v4beta/inference/api-keys/:id', async ({ params, request }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const keyId = Number(params.id);
    const index = mockApiKeys.findIndex((k) => k.id === keyId);

    if (index === -1) {
      return new Response(
        JSON.stringify({ errors: [{ reason: 'Not found' }] }),
        { status: 404 }
      );
    }

    const existingKey = mockApiKeys[index];
    const payload = (await request.json()) as Record<string, unknown>;

    // For playground keys: rotation with new credentials and expiry reset
    if (existingKey.key_type === 'playground') {
      const now = new Date().toISOString();
      const newKeyPrefix = `sk-aka-${Math.random().toString(36).substring(2, 8)}`;
      const newFullKey = `${newKeyPrefix}${Math.random().toString(36).substring(2, 20)}${Math.random().toString(36).substring(2, 20)}`;
      const newExpiry = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const rotatedKey: ApiKey = {
        ...existingKey,
        expiry: newExpiry,
        key: '[REDACTED]', // Full key only returned in response
        key_prefix: newKeyPrefix,
        status: 'active', // Reactivate if expired
        updated: now,
      };

      mockApiKeys[index] = rotatedKey;

      // Return with full key (only on rotation response)
      return makeResponse({
        ...rotatedKey,
        key: newFullKey,
      });
    }

    // For user keys: normal update
    const updatedKey = {
      ...existingKey,
      ...(payload.allowed_models !== undefined && {
        allowed_models: payload.allowed_models as string[],
      }),
      ...(payload.description !== undefined && {
        description: payload.description as string,
      }),
      ...(payload.expiry !== undefined && {
        expiry: payload.expiry as null | string,
      }),
      ...(payload.label !== undefined && { label: payload.label as string }),
      updated: new Date().toISOString(),
    };

    mockApiKeys[index] = updatedKey;
    return makeResponse(updatedKey);
  }),
];

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;
const MAX_MOCK_DAYS = 90;
const MAX_MOCK_HOURS = 48;
/**
 * Controls the `resource_metric` value returned by the mocked
 * `/inference/usage` endpoint.
 *
 * - `null` (default): simulates a legacy backend that predates the
 *   `resource_metric` field. The response omits `resource_metric` entirely
 *   and only includes the legacy `*_tokens` fields (no `cached`).
 * - any string (e.g. `'tokens'`, `'inference unit'`): the response includes
 *   `resource_metric` set to that value and only includes the new
 *   `input`/`output`/`cached`/`total` metric fields (no `*_tokens`).
 *
 * Change this single value to switch all mocked usage data between the two
 * modes.
 */
const MOCK_RESOURCE_METRIC: null | string = 'tokens';

const generateMockUsage = (
  groupBy: 'api-key' | 'model' = 'model',
  apiKeyId?: number,
  granularity: 'day' | 'hour' = 'hour',
  dateRange?: { end?: string; start?: string },
  resourceMetric: null | string = MOCK_RESOURCE_METRIC
): InferenceUsage => {
  const useResourceMetrics = resourceMetric !== null;

  // Usage scale mapping for API keys based on their characteristics
  const getApiKeyScale = (apiKey: ApiKey): number => {
    // Expired/revoked keys have no recent usage
    if (apiKey.status === 'expired' || apiKey.status === 'revoked') {
      return 0;
    }
    // Never-used keys should render as zero usage in UI details views.
    if (apiKey.last_used === null) {
      return 0;
    }
    // Scale based on key type and position (production keys have more usage)
    const scaleMap: Record<number, number> = {
      1: 800000, // Production Inference Key - highest usage
      2: 400000, // Dev Team Key - moderate usage
      4: 100000, // Staging Key - lower usage
    };
    return scaleMap[apiKey.id] || 50000; // Default scale for new keys
  };

  // Data sources based on groupBy
  // For API keys, use label as the id so it displays correctly in chart legends/filters
  // For models, derive usage scale from model parameters (larger models = more usage)
  const getModelScale = (model: InferenceModel): number => {
    const params = model.parameters.parameter_count_billions;
    // Scale usage based on model size: ~15k tokens per billion parameters
    // Embedding models get lower baseline usage
    const baseScale = model.type === 'embedding' ? 5000 : 15000;
    return params * baseScale;
  };

  let groups =
    groupBy === 'api-key'
      ? mockApiKeys.map((apiKey) => ({
          id: apiKey.label,
          label: apiKey.label,
          scale: getApiKeyScale(apiKey),
        }))
      : mockModels.map((model) => ({
          id: model.id,
          label: model.label,
          scale: getModelScale(model),
        }));

  // Filter by specific API key ID if provided (look up by numeric id, filter by label)
  if (apiKeyId !== undefined) {
    const apiKey = mockApiKeys.find((k) => k.id === apiKeyId);
    if (apiKey) {
      groups = groups.filter((g) => g.label === apiKey.label);
    } else {
      // If no match found, create a fallback entry
      groups = [
        {
          id: `API Key ${apiKeyId}`,
          label: `API Key ${apiKeyId}`,
          scale: 0,
        },
      ];
    }
  }

  // Note: The API returns ALL groups. Top N aggregation (e.g., "Top 5 + Other")
  // is handled by the UI/frontend, not by the API response.

  /**
   * Builds the metric fields for a single time-series/breakdown entry. Only
   * one field set is ever present, matching the real API: the new
   * `input`/`output`/`cached`/`total` fields when `resource_metric` is set,
   * or the legacy `*_tokens` fields when it is not.
   */
  const buildMetricFields = (input: number, output: number, cached: number) =>
    useResourceMetrics
      ? { cached, input, output, total: input + output + cached }
      : {
          input_tokens: input,
          output_tokens: output,
          total_tokens: input + output,
        };

  // Generate time series data: daily over the requested range, or hourly for the last 24 hours
  const timeSeries: InferenceUsageTimeSeries[] = [];

  if (granularity === 'day') {
    // One bucket per UTC day in the requested range, randomized on each call.
    const parsedEnd = dateRange?.end ? Date.parse(dateRange.end) : Number.NaN;
    const end = Number.isNaN(parsedEnd) ? Date.now() : parsedEnd;
    const parsedStart = dateRange?.start
      ? Date.parse(dateRange.start)
      : Number.NaN;
    const start = Number.isNaN(parsedStart)
      ? end - 6 * MS_PER_DAY
      : parsedStart;
    const firstDay = Math.floor(start / MS_PER_DAY);
    // An end exactly at midnight is exclusive.
    const lastDay = Math.ceil(end / MS_PER_DAY) - 1;
    const dayCount = Math.min(
      Math.max(lastDay - firstDay + 1, 0),
      MAX_MOCK_DAYS
    );

    for (let index = 0; index < dayCount; index++) {
      const day = firstDay + index;
      const bucket = new Date(day * MS_PER_DAY);

      for (const group of groups) {
        // Random factor in [0.4, 1.6) keeps day-to-day and period-to-period
        // swings visible without leaving a realistic range.
        const factor = 0.4 + Math.random() * 1.2;
        // A daily bucket covers 24 hourly buckets' worth of usage
        const scale = group.scale * 24 * factor;
        const input = Math.floor(0.45 * scale);
        const output = Math.floor(1.25 * scale);
        const cached = Math.floor(0.25 * scale);

        timeSeries.push({
          bucket: bucket.toISOString(),
          group_id: group.id,
          group_label: group.label,
          request_count: Math.max(1, Math.floor(0.2 * scale)),
          ...buildMetricFields(input, output, cached),
        });
      }
    }
  } else {
    // One bucket per hour in the requested range, defaulting to the last 24 hours.
    const parsedEnd = dateRange?.end ? Date.parse(dateRange.end) : Number.NaN;
    const end = Number.isNaN(parsedEnd) ? Date.now() : parsedEnd;
    const parsedStart = dateRange?.start
      ? Date.parse(dateRange.start)
      : Number.NaN;
    const firstBucket = Number.isNaN(parsedStart)
      ? Math.floor(end / MS_PER_HOUR) - 23
      : Math.floor(parsedStart / MS_PER_HOUR);
    // An end exactly on the hour is exclusive.
    const lastBucket = Math.ceil(end / MS_PER_HOUR) - 1;
    const bucketCount = Math.min(
      Math.max(lastBucket - firstBucket + 1, 0),
      MAX_MOCK_HOURS
    );

    for (let index = 0; index < bucketCount; index++) {
      const bucket = new Date((firstBucket + index) * MS_PER_HOUR);

      for (const group of groups) {
        const scale = group.scale;
        // Scale usage based on group's usage pattern
        const input = Math.floor((Math.random() * 0.5 + 0.2) * scale);
        const output = Math.floor((Math.random() * 1.5 + 0.5) * scale);
        const cached = Math.floor((Math.random() * 0.3 + 0.1) * scale);
        // Request count scales with usage - in similar magnitude to tokens
        const requestCount = Math.max(
          1,
          Math.floor((Math.random() * 0.3 + 0.1) * scale)
        );
        timeSeries.push({
          bucket: bucket.toISOString(),
          group_id: group.id,
          group_label: group.label,
          request_count: requestCount,
          ...buildMetricFields(input, output, cached),
        });
      }
    }
  }

  // Calculate totals from time series. The entries only ever have one set of
  // input/output fields populated (new metric fields or legacy `*_tokens`),
  // so sum whichever one is present.
  const sumEntries = (entries: InferenceUsageTimeSeries[]) => ({
    cached: entries.reduce((sum, t) => sum + (t.cached ?? 0), 0),
    input: entries.reduce(
      (sum, t) => sum + (t.input ?? t.input_tokens ?? 0),
      0
    ),
    output: entries.reduce(
      (sum, t) => sum + (t.output ?? t.output_tokens ?? 0),
      0
    ),
  });
  const {
    cached: totalCached,
    input: totalInput,
    output: totalOutput,
  } = sumEntries(timeSeries);
  const totalRequests = timeSeries.reduce((sum, t) => sum + t.request_count, 0);
  const failedRequests = Math.floor(totalRequests * 0.01);

  // Generate breakdown by group
  const breakdown = groups.map((group) => {
    const groupData = timeSeries.filter((t) => t.group_id === group.id);
    const { cached, input, output } = sumEntries(groupData);
    const groupTotal = input + output + cached;
    const overallTotal = totalInput + totalOutput + totalCached;
    return {
      id: group.id,
      label: group.label,
      percentage: Math.round((groupTotal / overallTotal) * 1000) / 10,
      request_count: groupData.reduce((sum, t) => sum + t.request_count, 0),
      ...buildMetricFields(input, output, cached),
    };
  });

  return {
    breakdown,
    summary: {
      avg_latency_ms: Math.round(Math.random() * 200 + 150),
      failed_requests: failedRequests,
      ...(useResourceMetrics && { resource_metric: resourceMetric }),
      successful_requests: totalRequests - failedRequests,
      total_requests: totalRequests,
      ...buildMetricFields(totalInput, totalOutput, totalCached),
    },
    time_series: timeSeries,
  };
};

/**
 * POST /v4beta/inference/usage
 * Returns usage statistics
 *
 * Supported request parameters:
 * - group_by: 'model' | 'api_key' (defaults to 'model')
 * - api_key_id: number (optional, filters results to specific API key)
 * - model_id: string (optional, filters results to specific model)
 * - granularity: 'hour' | 'day' (defaults to 'hour'; one randomized bucket per UTC hour or day in start_date..end_date, defaulting to the last 24 hours or 7 days)
 * - resource_metric: 'tokens' | 'inference unit' (accepted, values are returned as-is)
 * - start_date: string (ISO date)
 * - end_date: string (ISO date; exclusive when exactly on a bucket boundary)
 * - include_breakdown: boolean (defaults to true)
 * - include_time_series: boolean (defaults to true)
 * - resource_metric: string (optional, when set the response echoes it so the
 *   UI uses the new input/output/cached/total fields; otherwise defaults to
 *   MOCK_RESOURCE_METRIC)
 * - top_n: number (for future use, limits breakdown results)
 */
export const getUsage = (_mockState: MockState) => [
  http.post('*/v4beta/inference/usage', async ({ request }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      // The usage endpoint supports an empty POST body.
      // Default to an empty options object when no JSON body is provided.
      body = {};
    }

    // Extract and validate parameters with defaults
    const groupBy = (body?.group_by === 'api-key' ? 'api-key' : 'model') as
      | 'api-key'
      | 'model';
    const apiKeyId =
      typeof body?.api_key_id === 'number' ? body.api_key_id : undefined;
    const modelId =
      typeof body?.model_id === 'string' ? body.model_id : undefined;

    // Two scenarios:
    // 1. The query specifies `resource_metric` -> reflect it in the response so
    //    the UI uses the new input/output/cached/total fields.
    // 2. The query omits it -> fall back to `MOCK_RESOURCE_METRIC` (the
    //    configurable default), which may be null (legacy `*_tokens`) or a
    //    string (new fields).
    const resourceMetric =
      typeof body?.resource_metric === 'string'
        ? body.resource_metric
        : MOCK_RESOURCE_METRIC;
    // Note: top_n parsed but not yet used
    const granularity = body?.granularity === 'day' ? 'day' : 'hour';
    const dateRange = {
      end: typeof body?.end_date === 'string' ? body.end_date : undefined,
      start: typeof body?.start_date === 'string' ? body.start_date : undefined,
    };
    const includeBreakdown = body?.include_breakdown !== false;
    const includeTimeSeries = body?.include_time_series !== false;

    let usage = generateMockUsage(
      groupBy,
      apiKeyId,
      granularity,
      dateRange,
      resourceMetric
    );

    // Apply optional model_id filter when grouping by model
    if (modelId && groupBy === 'model') {
      usage = {
        ...usage,
        breakdown: usage.breakdown.filter((item) => item.id === modelId),
        time_series: usage.time_series.filter(
          (entry) => entry.group_id === modelId
        ),
      };
    }

    // Conditionally include breakdown and time_series based on request params
    return makeResponse({
      breakdown: includeBreakdown ? usage.breakdown : [],
      summary: usage.summary,
      time_series: includeTimeSeries ? usage.time_series : [],
    });
  }),
];

/**
 * GET /v4beta/inference/api-keys (new-customer simulation)
 * Returns an empty list, as if the account has never created an API key.
 */
export const getApiKeysEmpty = (_mockState: MockState) => [
  http.get('*/v4beta/inference/api-keys', async ({ request }) => {
    return makePaginatedResponse({
      data: [],
      request,
    });
  }),
];

/**
 * POST /v4beta/inference/usage (new-customer simulation)
 * Returns zeroed usage, as if the account has never run inference.
 */
export const getUsageEmpty = (_mockState: MockState) => [
  http.post('*/v4beta/inference/usage', async () => {
    const emptyUsage: InferenceUsage = {
      breakdown: [],
      summary: {
        avg_latency_ms: 0,
        failed_requests: 0,
        // Only one field set is ever present, matching the real API: the
        // new metric fields when `resource_metric` is set, or the legacy
        // `*_tokens` fields (with `resource_metric` omitted) when not.
        ...(MOCK_RESOURCE_METRIC !== null
          ? { cached: 0, input: 0, output: 0, total: 0 }
          : { input_tokens: 0, output_tokens: 0, total_tokens: 0 }),
        ...(MOCK_RESOURCE_METRIC !== null && {
          resource_metric: MOCK_RESOURCE_METRIC,
        }),
        successful_requests: 0,
        total_requests: 0,
      },
      time_series: [],
    };

    return makeResponse(emptyUsage);
  }),
];
