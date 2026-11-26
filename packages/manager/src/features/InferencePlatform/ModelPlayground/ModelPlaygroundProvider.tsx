import { createChatCompletion } from '@linode/api-v4';
import { useInferenceModelDetailQuery, useProfile } from '@linode/queries';
import { useNavigate, useSearch } from '@tanstack/react-router';
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { getExtraPresets, isMSWEnabled } from 'src/dev-tools/utils';
import { useFlags } from 'src/hooks/useFlags';
import {
  getInferenceParameters,
  mockModels,
} from 'src/mocks/presets/crud/handlers/mockInferenceModels';

import { useInferencePlaygroundKeyAuthorization } from '../hooks/useInferenceApiKeyPermissions';
import { useInferenceStream } from '../hooks/useInferenceStream';
import {
  classifyNetworkError,
  extractApiErrorMessage,
  parseErrorBody,
} from '../inferenceErrors';
import {
  INFERENCE_REQUEST_TIMEOUT_MS,
  requestInferenceChatCompletion,
  serializeInferenceChatCompletion,
} from '../inferenceService';
import { getOrCreatePlaygroundKey } from '../playgroundKeyService';
import {
  supportsImageInput,
  toInferenceChatMessage,
  validateImageFiles,
} from './attachmentUtils';
import {
  type Attachment,
  type Message,
  type MessageMetadata,
  ModelPlaygroundAccessContext,
  ModelPlaygroundInputContext,
  ModelPlaygroundModelContext,
  ModelPlaygroundOptionsContext,
  ModelPlaygroundOutputContext,
} from './ModelPlaygroundContext';
import {
  buildApiOptionsForModel,
  getPlaygroundSettingsFromModelDetails,
  INITIAL_PLAYGROUND_SETTINGS,
  parseThinking,
} from './utils';

const MOCK_PROVIDER = 'google';

interface Props {
  children: React.ReactNode;
}

export const ModelPlaygroundProvider = ({ children }: Props) => {
  const search = useSearch({ strict: false }) as { model?: string };
  const modelFromUrl = search.model;
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const keyAuthorization = useInferencePlaygroundKeyAuthorization();
  const { permissions } = keyAuthorization;
  const canUsePlayground = keyAuthorization.canCreatePlayground;
  const accessRef = useRef(canUsePlayground);
  const requestVersionRef = useRef(0);
  if (accessRef.current !== canUsePlayground) {
    requestVersionRef.current += 1;
  }
  accessRef.current = canUsePlayground;
  const [credentialError, setCredentialError] = useState('');
  const [credentialStatus, setCredentialStatus] = useState('');

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [imageErrorState, setImageErrorState] = useState<null | {
    id: string;
    message: string;
  }>(null);
  const imageError = imageErrorState?.message ?? null;
  const setImageError = useCallback((message: null | string) => {
    setImageErrorState(
      message === null ? null : { id: crypto.randomUUID(), message }
    );
  }, []);
  const onImageErrorDismiss = useCallback((id: string | undefined) => {
    setImageErrorState((current) => (current?.id === id ? null : current));
  }, []);
  const previewUrlsRef = useRef(new Set<string>());
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<null | string>(
    null
  );
  const activeAssistantIdRef = useRef<null | string>(null);
  const cancellingAssistantIdRef = useRef<null | string>(null);
  const [selectedModel, setSelectedModel] = useState(modelFromUrl ?? '');

  const flags = useFlags();

  const { onSettingsChange: updateSettings, settings } = useContext(
    ModelPlaygroundOptionsContext
  );
  const onSettingsChange = useCallback(
    (patch: Partial<typeof settings>) => {
      if (accessRef.current) updateSettings(patch);
    },
    [updateSettings]
  );
  const {
    data: apiModelDetails,
    isError: isApiModelDetailsError,
    isLoading: isApiModelDetailsLoading,
  } = useInferenceModelDetailQuery(selectedModel);

  // When the 2026 beta features flag is OFF, fall back to the local mock
  // catalog (`mockModels` + `getInferenceParameters`) whenever the real API
  // returned no data or errored for the selected model. This keeps the
  // playground functional in pre-beta environments where the detail
  // endpoint may not yet return the rich parameter schema, while still
  // preferring live data whenever the API provides it.
  const mockModelDetails = useMemo(() => {
    if (!selectedModel) {
      return undefined;
    }
    const base = mockModels.find((m) => m.id === selectedModel);
    if (!base) {
      return undefined;
    }
    return {
      ...base,
      inference_parameters: getInferenceParameters(base.id),
    };
  }, [selectedModel]);

  const modelDetails = useMemo(() => {
    if (flags.inferencePlatform2026Beta) {
      return apiModelDetails;
    }
    // Prefer the mock schema immediately when available so controls render
    // without waiting for the API round-trip. Fall back to whatever the API
    // eventually returns if we don't have a mock for the selected model.
    return mockModelDetails ?? apiModelDetails;
  }, [flags.inferencePlatform2026Beta, apiModelDetails, mockModelDetails]);

  // Suppress the "Unable to load this model's options" fallback message
  // whenever we're actually rendering usable mock data — the controls will
  // work fine off the mock schema, so surfacing an error would be
  // misleading.
  const isModelDetailsError =
    isApiModelDetailsError &&
    !(!flags.inferencePlatform2026Beta && mockModelDetails !== undefined);

  // While the mock is providing controls, don't block the sidebar behind
  // a loading spinner waiting for the (irrelevant) API call.
  const isModelDetailsLoading =
    isApiModelDetailsLoading &&
    !(!flags.inferencePlatform2026Beta && mockModelDetails !== undefined);

  const canAttachImages =
    modelDetails?.id === selectedModel &&
    !isModelDetailsLoading &&
    supportsImageInput(modelDetails);

  useEffect(() => {
    if (!modelDetails || modelDetails.id !== selectedModel) return;
    onSettingsChange(getPlaygroundSettingsFromModelDetails(modelDetails));
  }, [canUsePlayground, modelDetails, onSettingsChange, selectedModel]);

  const { cancel, stream } = useInferenceStream();
  const nonStreamAbortRef = useRef<AbortController | null>(null);

  const onCancel = useCallback(() => {
    const assistantId = activeAssistantIdRef.current;
    const cancelledAt = Date.now();
    cancellingAssistantIdRef.current = assistantId;
    try {
      cancel();
    } finally {
      cancellingAssistantIdRef.current = null;
    }
    requestVersionRef.current += 1;
    if (assistantId) {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === assistantId
            ? {
                ...message,
                metadata: {
                  ...message.metadata,
                  cancelled: true,
                  durationMs: cancelledAt - (message.startedAt ?? cancelledAt),
                },
              }
            : message
        )
      );
    }
    setCredentialStatus('');
    nonStreamAbortRef.current?.abort();
    isLoadingRef.current = false;
    activeAssistantIdRef.current = null;
    setIsLoading(false);
    setStreamingMessageId(null);
  }, [cancel]);

  useEffect(() => {
    if (!canUsePlayground) {
      onCancel();
    }
  }, [canUsePlayground, onCancel]);

  // Abort any in-flight request if the user navigates away from the playground.
  useEffect(() => {
    return () => {
      requestVersionRef.current += 1;
      cancel();
      nonStreamAbortRef.current?.abort();
    };
  }, [cancel]);

  // Refs keep onSend stable to avoid consumer rerenders during streaming
  const inputValueRef = useRef(inputValue);
  const isLoadingRef = useRef(isLoading);
  const messagesRef = useRef(messages);
  const modelDetailsRef = useRef(modelDetails);
  const selectedModelRef = useRef(selectedModel);
  const settingsRef = useRef(settings);
  const attachmentsRef = useRef(attachments);
  const canAttachImagesRef = useRef(canAttachImages);

  inputValueRef.current = inputValue;
  isLoadingRef.current = isLoading;
  messagesRef.current = messages;
  modelDetailsRef.current = modelDetails;
  selectedModelRef.current = selectedModel;
  settingsRef.current = settings;
  attachmentsRef.current = attachments;
  canAttachImagesRef.current = canAttachImages;

  useEffect(() => {
    const retained = new Set([
      ...attachments.map(({ previewUrl }) => previewUrl),
      ...messages.flatMap((message) =>
        (message.attachments ?? []).map(({ previewUrl }) => previewUrl)
      ),
    ]);
    for (const previewUrl of previewUrlsRef.current) {
      if (!retained.has(previewUrl)) {
        URL.revokeObjectURL(previewUrl);
        previewUrlsRef.current.delete(previewUrl);
      }
    }
  }, [attachments, messages]);

  useEffect(
    () => () => {
      for (const previewUrl of previewUrlsRef.current)
        URL.revokeObjectURL(previewUrl);
      previewUrlsRef.current.clear();
    },
    []
  );

  useEffect(() => {
    if (
      !modelDetails ||
      modelDetails.id !== selectedModel ||
      isModelDetailsLoading
    )
      return;
    if (!supportsImageInput(modelDetails)) {
      attachmentsRef.current = [];
      setAttachments([]);
      setImageError(null);
    }
  }, [modelDetails, selectedModel, isModelDetailsLoading]);

  const onModelChange = useCallback(
    (model: string) => {
      if (model !== selectedModelRef.current) {
        onCancel();
        messagesRef.current = [];
        setMessages([]);
        setCredentialError('');
        setImageError(null);
        selectedModelRef.current = model;
        canAttachImagesRef.current = false;
        setSelectedModel(model);
        onSettingsChange(INITIAL_PLAYGROUND_SETTINGS);
      }
      navigate({
        search: (prev) => ({ ...prev, model: model || undefined }),
        to: '/inference-platform/model-playground',
      });
    },
    [navigate, onCancel, onSettingsChange]
  );

  const applyStreamStart = useCallback((id: string, startedAt: number) => {
    activeAssistantIdRef.current = id;
    setMessages((prev) => [
      ...prev,
      { content: '', id, role: 'assistant', startedAt },
    ]);
    setStreamingMessageId(id);
  }, []);

  const applyStreamChunk = useCallback(
    (
      id: string,
      parsed: { content: string; thinking?: string },
      timeToFirstTokenMs?: number
    ) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                ...parsed,
                ...(timeToFirstTokenMs !== undefined && { timeToFirstTokenMs }),
              }
            : m
        )
      );
    },
    []
  );

  const applyStreamComplete = useCallback(
    (
      id: string,
      final: { content: string; thinking?: string },
      metadata?: MessageMetadata
    ) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, ...final, ...(metadata && { metadata }) } : m
        )
      );
      if (activeAssistantIdRef.current === id) {
        activeAssistantIdRef.current = null;
        isLoadingRef.current = false;
        setStreamingMessageId(null);
        setIsLoading(false);
      }
    },
    []
  );

  const applyStreamError = useCallback((id: string, errorMessage?: string) => {
    const error = errorMessage ?? 'There was an error generating a response.';
    const now = Date.now();
    setMessages((prev) =>
      prev.map((m) =>
        m.id !== id
          ? m
          : {
              ...m,
              error,
              ...(m.startedAt !== undefined && {
                metadata: { durationMs: now - m.startedAt },
              }),
            }
      )
    );
    if (activeAssistantIdRef.current === id) {
      activeAssistantIdRef.current = null;
      isLoadingRef.current = false;
      setStreamingMessageId(null);
      setIsLoading(false);
    }
  }, []);

  const onSend = useCallback(async () => {
    const trimmed = inputValueRef.current.trim();
    const currentAttachments = [...attachmentsRef.current];
    if (
      !accessRef.current ||
      (!trimmed && currentAttachments.length === 0) ||
      (currentAttachments.length > 0 && !canAttachImagesRef.current) ||
      isLoadingRef.current ||
      !selectedModelRef.current
    )
      return;

    const requestVersion = ++requestVersionRef.current;
    const isCurrentRequest = () =>
      accessRef.current && requestVersion === requestVersionRef.current;
    isLoadingRef.current = true;
    setIsLoading(true);
    setCredentialError('');
    const useMock =
      isMSWEnabled &&
      getExtraPresets().includes('inferencePlatform:chat-completions');
    let apiKey = '';
    if (!useMock) {
      setCredentialStatus('Preparing your Playground API key...');
      try {
        if (!profile?.username) throw new Error('Missing profile');
        apiKey = await getOrCreatePlaygroundKey(
          profile.username,
          {
            authorizeRotation: keyAuthorization.authorizeRotation,
            get canCreatePlayground() {
              return accessRef.current && keyAuthorization.canCreatePlayground;
            },
          },
          (message) => {
            if (isCurrentRequest()) setCredentialStatus(message);
          }
        );
      } catch {
        if (isCurrentRequest()) {
          setCredentialError(
            'Unable to prepare a Playground API key. Retry your prompt. If this continues, ask an account administrator to check your API key permissions.'
          );
          isLoadingRef.current = false;
          setIsLoading(false);
        }
        return;
      } finally {
        if (isCurrentRequest()) setCredentialStatus('');
      }
    }
    if (!isCurrentRequest()) return;

    const userMessage: Message = {
      ...(currentAttachments.length > 0 && { attachments: currentAttachments }),
      content: trimmed,
      id: crypto.randomUUID(),
      role: 'user',
    };

    let conversationMessages;
    try {
      conversationMessages = await Promise.all(
        [...messagesRef.current, userMessage]
          .filter(
            (message) =>
              message.role === 'user' ||
              (Boolean(message.content) && !message.error)
          )
          .map(toInferenceChatMessage)
      );
    } catch (error) {
      if (isCurrentRequest()) {
        setImageError(
          error instanceof Error ? error.message : 'Could not encode the image.'
        );
        isLoadingRef.current = false;
        setIsLoading(false);
      }
      return;
    }
    if (!isCurrentRequest()) return;
    const requestMessages = settingsRef.current.systemPrompt
      ? [
          {
            content: settingsRef.current.systemPrompt,
            role: 'system' as const,
          },
          ...conversationMessages,
        ]
      : conversationMessages;
    const requestBody = serializeInferenceChatCompletion(
      requestMessages,
      selectedModelRef.current,
      buildApiOptionsForModel(settingsRef.current, modelDetailsRef.current)
    );
    if (new TextEncoder().encode(requestBody).byteLength > 8_000_000) {
      setImageError(
        'This conversation exceeds the 8 MB request size limit. Remove pending images or clear context before sending.'
      );
      isLoadingRef.current = false;
      setIsLoading(false);
      return;
    }
    setImageError(null);
    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    attachmentsRef.current = [];
    setAttachments([]);
    setIsLoading(true);

    const restoreImageDraft = () => {
      if (!isCurrentRequest() || currentAttachments.length === 0) return;
      setMessages((previous) =>
        previous.filter((message) => message.id !== userMessage.id)
      );
      inputValueRef.current = trimmed;
      setInputValue(trimmed);
      attachmentsRef.current = currentAttachments;
      setAttachments(currentAttachments);
    };

    if (!useMock) {
      // Streaming path
      if (settingsRef.current.stream) {
        await stream(
          conversationMessages,
          selectedModelRef.current,
          apiKey,
          {
            onChunk: (...args) => {
              if (isCurrentRequest()) applyStreamChunk(...args);
            },
            onComplete: (...args) => {
              const [id, , metadata] = args;
              if (
                isCurrentRequest() ||
                (cancellingAssistantIdRef.current === id && metadata?.cancelled)
              ) {
                applyStreamComplete(...args);
              }
            },
            onError: (...args) => {
              if (isCurrentRequest()) {
                restoreImageDraft();
                applyStreamError(...args);
              }
            },
            onStart: (...args) => {
              if (isCurrentRequest()) applyStreamStart(...args);
            },
          },
          settingsRef.current,
          modelDetailsRef.current
        );
        return;
      }

      // Non-streaming path
      const assistantId = crypto.randomUUID();
      const startTime = Date.now();
      applyStreamStart(assistantId, startTime);
      const nonStreamAbort = new AbortController();
      nonStreamAbortRef.current = nonStreamAbort;

      const nonStreamTimeoutId = setTimeout(() => {
        nonStreamAbort.abort('timeout');
      }, INFERENCE_REQUEST_TIMEOUT_MS);

      try {
        const apiOptions = buildApiOptionsForModel(
          settingsRef.current,
          modelDetailsRef.current
        );
        const requestMessages = settingsRef.current.systemPrompt
          ? [
              {
                content: settingsRef.current.systemPrompt,
                role: 'system' as const,
              },
              ...conversationMessages,
            ]
          : conversationMessages;

        const response = await requestInferenceChatCompletion(
          requestMessages,
          selectedModelRef.current,
          apiKey,
          apiOptions,
          nonStreamAbort.signal
        );

        // A non-ok status or a 200 with a non-JSON content-type (e.g. a
        // gateway HTML error page) both indicate an error body.
        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.includes('application/json')) {
          const msg = await extractApiErrorMessage(response);
          throw new Error(msg);
        }

        const data = await response.json();
        if (!isCurrentRequest()) return;
        if (nonStreamAbort.signal.aborted) {
          throw new DOMException('Request cancelled', 'AbortError');
        }
        const durationMs = Date.now() - startTime;

        // Some gateways return 200 with an error body instead of a 4xx status.
        const bodyError = parseErrorBody(data);
        if (bodyError) {
          throw new Error(bodyError);
        }

        const raw = data.choices?.[0]?.message?.content ?? '';
        const rawReasoning = data.choices?.[0]?.message?.reasoning ?? '';

        if (!raw && !rawReasoning) {
          throw new Error('The inference service returned an empty response.');
        }

        const completionTokens: number | undefined =
          data.usage?.completion_tokens ?? undefined;
        const finishReason: string | undefined =
          data.choices?.[0]?.finish_reason ?? undefined;
        const stopReason: string | undefined =
          data.choices?.[0]?.stop_reason ?? undefined;
        const promptTokens: number | undefined =
          data.usage?.prompt_tokens ?? undefined;
        const { content: assistantContent, thinking } = rawReasoning
          ? { content: raw, thinking: rawReasoning }
          : parseThinking(raw);

        applyStreamComplete(
          assistantId,
          { content: assistantContent, thinking },
          {
            completionTokens,
            durationMs,
            finishReason,
            promptTokens,
            stopReason,
          }
        );
      } catch (err) {
        if (!isCurrentRequest()) return;
        if (nonStreamAbort.signal.aborted) {
          if (nonStreamAbort.signal.reason === 'timeout') {
            restoreImageDraft();
            applyStreamError(
              assistantId,
              'Request timed out. Please try again.'
            );
          } else {
            applyStreamComplete(
              assistantId,
              { content: '' },
              {
                cancelled: true,
                durationMs: Date.now() - startTime,
              }
            );
          }
        } else {
          restoreImageDraft();
          applyStreamError(assistantId, classifyNetworkError(err));
        }
      } finally {
        clearTimeout(nonStreamTimeoutId);
        if (nonStreamAbortRef.current === nonStreamAbort) {
          nonStreamAbortRef.current = null;
        }
      }
      return;
    }

    // MSW mock path
    const assistantId = crypto.randomUUID();
    const startTime = Date.now();
    applyStreamStart(assistantId, startTime);
    try {
      const response = await createChatCompletion({
        messages: conversationMessages,
        model: selectedModelRef.current,
        provider: MOCK_PROVIDER,
      });
      if (!isCurrentRequest()) return;
      const raw = response.choices[0]?.message.content ?? '';
      const { content: assistantContent, thinking } = parseThinking(raw);
      applyStreamComplete(
        assistantId,
        { content: assistantContent, thinking },
        {
          durationMs: Date.now() - startTime,
        }
      );
    } catch {
      if (isCurrentRequest()) {
        restoreImageDraft();
        applyStreamError(assistantId);
      }
    }
  }, [
    applyStreamChunk,
    applyStreamComplete,
    applyStreamError,
    applyStreamStart,
    keyAuthorization,
    profile?.username,
    stream,
  ]);

  const onClearMessages = useCallback(() => {
    onCancel();
    messagesRef.current = [];
    setMessages([]);
    attachmentsRef.current = [];
    setAttachments([]);
    setImageError(null);
  }, [onCancel]);

  const onAttachmentAdd = useCallback((files: File[]) => {
    if (
      !accessRef.current ||
      !canAttachImagesRef.current ||
      isLoadingRef.current
    )
      return;
    const { accepted, errors } = validateImageFiles(files);
    setImageError(errors.length ? errors.join(' ') : null);
    const added = accepted.map((file): Attachment => {
      const previewUrl = URL.createObjectURL(file);
      previewUrlsRef.current.add(previewUrl);
      return { file, id: crypto.randomUUID(), name: file.name, previewUrl };
    });
    attachmentsRef.current = [...attachmentsRef.current, ...added];
    setAttachments(attachmentsRef.current);
  }, []);

  const onAttachmentRemove = useCallback((id: string) => {
    if (!accessRef.current || isLoadingRef.current) return;
    attachmentsRef.current = attachmentsRef.current.filter(
      (attachment) => attachment.id !== id
    );
    setAttachments(attachmentsRef.current);
    setImageError(null);
  }, []);

  const inputContextValue = useMemo(
    () => ({
      attachments,
      canAttachImages,
      imageError,
      imageErrorId: imageErrorState?.id,
      onImageErrorDismiss,
      inputValue,
      isLoading,
      onAttachmentAdd,
      onAttachmentRemove,
      onCancel,
      onClearMessages,
      onInputChange: (value: string) => {
        if (accessRef.current) setInputValue(value);
      },
      onSend,
    }),
    [
      attachments,
      canAttachImages,
      imageError,
      imageErrorState,
      onImageErrorDismiss,
      inputValue,
      isLoading,
      onAttachmentAdd,
      onAttachmentRemove,
      onCancel,
      onClearMessages,
      onSend,
    ]
  );

  const modelContextValue = useMemo(
    () => ({
      isModelDetailsError,
      isModelDetailsLoading,
      modelDetails,
      onModelChange,
      selectedModel,
    }),
    [
      isModelDetailsError,
      isModelDetailsLoading,
      modelDetails,
      onModelChange,
      selectedModel,
    ]
  );

  const outputContextValue = useMemo(
    () => ({
      credentialStatus,
      isLoading,
      messages,
      streamingMessageId,
    }),
    [credentialStatus, isLoading, messages, streamingMessageId]
  );

  return (
    <ModelPlaygroundAccessContext.Provider
      value={{
        canUsePlayground,
        credentialError,
        isChecking: permissions.isChecking,
        isError: permissions.isError,
        retry: () => {
          permissions.refetch();
        },
      }}
    >
      <ModelPlaygroundOptionsContext.Provider
        value={{ onSettingsChange, settings }}
      >
        <ModelPlaygroundInputContext.Provider value={inputContextValue}>
          <ModelPlaygroundModelContext.Provider value={modelContextValue}>
            <ModelPlaygroundOutputContext.Provider value={outputContextValue}>
              {children}
            </ModelPlaygroundOutputContext.Provider>
          </ModelPlaygroundModelContext.Provider>
        </ModelPlaygroundInputContext.Provider>
      </ModelPlaygroundOptionsContext.Provider>
    </ModelPlaygroundAccessContext.Provider>
  );
};
