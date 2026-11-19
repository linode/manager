import { BETA_API_ROOT } from '../constants';
import Request, {
  setData,
  setMethod,
  setParams,
  setURL,
  setXFilter,
} from '../request';

import type { Filter, Params, ResourcePage } from '../types';
import type {
  ApiKey,
  ChatRequestBody,
  ChatResponseBody,
  CreateApiKeyPayload,
  CreateApiKeyResponse,
  InferenceModel,
  InferenceModelsResponse,
  InferenceQuota,
  InferenceQuotaUsage,
  InferenceUsage,
  InferenceUsageCredits,
  InferenceUsageRequest,
  UpdateApiKeyPayload,
} from './types';

/**
 * createChatCompletion
 *
 * Sends a chat completion request to the Inference Platform API.
 *
 * @param data { ChatRequestBody } the request payload including model, provider, and messages.
 */
export const createChatCompletion = (data: ChatRequestBody) =>
  Request<ChatResponseBody>(
    setURL(`${BETA_API_ROOT}/inference/chat/completions`),
    setMethod('POST'),
    setData(data),
  );

/**
 * getApiKeys
 *
 * Returns a paginated list of API keys for the Inference Platform.
 */
export const getApiKeys = (params?: Params, filter?: Filter) =>
  Request<ResourcePage<ApiKey>>(
    setURL(`${BETA_API_ROOT}/inference/api-keys`),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

/**
 * createApiKey
 *
 * Creates a new API key for the Inference Platform.
 * Returns the full API key (only shown once on creation).
 */
export const createApiKey = (data: CreateApiKeyPayload) =>
  Request<CreateApiKeyResponse>(
    setURL(`${BETA_API_ROOT}/inference/api-keys`),
    setMethod('POST'),
    setData(data),
  );

/**
 * revokeApiKey
 *
 * Revokes an Inference API key.
 * The key remains in the list but can no longer be used.
 */
export const revokeApiKey = (keyId: number) =>
  Request<ApiKey>(
    setURL(`${BETA_API_ROOT}/inference/api-keys/${keyId}/revoke`),
    setMethod('POST'),
  );

/**
 * deleteApiKey
 *
 * Permanently deletes an Inference API key.
 */
export const deleteApiKey = (keyId: number) =>
  Request<object>(
    setURL(`${BETA_API_ROOT}/inference/api-keys/${keyId}`),
    setMethod('DELETE'),
  );

/**
 * updateApiKey
 *
 * Updates an Inference API key.
 * For playground keys, this performs credential rotation and returns the new full key.
 * For user keys, this updates label/description.
 */
export const updateApiKey = (keyId: number, data: UpdateApiKeyPayload) =>
  Request<CreateApiKeyResponse>(
    setURL(`${BETA_API_ROOT}/inference/api-keys/${keyId}`),
    setMethod('PUT'),
    setData(data),
  );

/**
 * getInferenceModels
 *
 * Returns the list of available inference models.
 */
export const getInferenceModels = () =>
  Request<InferenceModelsResponse>(
    setURL(`${BETA_API_ROOT}/inference/models`),
    setMethod('GET'),
  );

/**
 * getInferenceModelsResourcePage
 *
 * Returns a paginated list of inference models.
 */
export const getInferenceModelsResourcePage = (
  params?: Params,
  filter?: Filter,
) =>
  Request<ResourcePage<InferenceModel>>(
    setURL(`${BETA_API_ROOT}/inference/models`),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

/**
 * getInferenceModelDetail
 *
 * Returns the full details for a single inference model.
 */
export const getInferenceModelDetail = (modelId: string) =>
  Request<InferenceModel>(
    setURL(
      `${BETA_API_ROOT}/inference/models/${encodeURIComponent(modelId)}/details`,
    ),
    setMethod('GET'),
  );

/**
 * getInferenceUsage
 *
 * Returns usage statistics for the Inference Platform.
 *
 * @param data Optional request body with filtering parameters (e.g., date range, group_by)
 */
export const getInferenceUsage = (data?: InferenceUsageRequest) =>
  Request<InferenceUsage>(
    setURL(`${BETA_API_ROOT}/inference/usage`),
    setMethod('POST'),
    setData(data),
  );

/**
 * getInferenceUsageCredits
 *
 * Returns the current credits (total, used, remaining) for the
 * authenticated account's Inference Platform usage.
 */
export const getInferenceUsageCredits = () =>
  Request<InferenceUsageCredits>(
    setURL(`${BETA_API_ROOT}/inference/usage/limits`),
    setMethod('GET'),
  );

/**
 * getInferenceQuotas
 *
 * Returns a paginated list of inference quotas for the authenticated account.
 * Supports pagination (page, page_size) and filtering by type via X-Filter.
 */
export const getInferenceQuotas = (params?: Params, filter?: Filter) =>
  Request<ResourcePage<InferenceQuota>>(
    setURL(`${BETA_API_ROOT}/inference/quotas`),
    setMethod('GET'),
    setParams(params),
    setXFilter(filter),
  );

/**
 * getInferenceQuotaDetail
 *
 * Returns the details for a single inference quota by its ID.
 */
export const getInferenceQuotaDetail = (quotaId: string) =>
  Request<InferenceQuota>(
    setURL(`${BETA_API_ROOT}/inference/quotas/${encodeURIComponent(quotaId)}`),
    setMethod('GET'),
  );

/**
 * getInferenceQuotaUsage
 *
 * Returns the current usage against a single inference quota by its ID.
 */
export const getInferenceQuotaUsage = (quotaId: string) =>
  Request<InferenceQuotaUsage>(
    setURL(
      `${BETA_API_ROOT}/inference/quotas/${encodeURIComponent(quotaId)}/usage`,
    ),
    setMethod('GET'),
  );
