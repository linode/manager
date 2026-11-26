import React from 'react';

import { INITIAL_PLAYGROUND_SETTINGS } from './utils';

import type { PlaygroundSettings } from './types';
import type { InferenceModel } from '@linode/api-v4';

export interface MessageMetadata {
  cancelled?: boolean;
  completionTokens?: number;
  durationMs: number;
  finishReason?: string;
  promptTokens?: number;
  stopReason?: string;
}

export const ModelPlaygroundAccessContext = React.createContext({
  canUsePlayground: false,
  credentialError: '',
  isChecking: true,
  isError: false,
  retry: () => undefined,
});

export interface Attachment {
  file: File;
  id: string;
  name: string;
  previewUrl: string;
}

export interface Message {
  attachments?: Attachment[];
  content: string;
  error?: string;
  id: string;
  metadata?: MessageMetadata;
  role: 'assistant' | 'user';
  startedAt?: number;
  thinking?: string;
  timeToFirstTokenMs?: number;
}

export interface ModelPlaygroundInputContextValue {
  attachments: Attachment[];
  canAttachImages: boolean;
  imageError: null | string;
  imageErrorId?: string;
  inputValue: string;
  isLoading: boolean;
  onAttachmentAdd: (files: File[]) => void;
  onAttachmentRemove: (id: string) => void;
  onCancel: () => void;
  onClearMessages: () => void;
  onImageErrorDismiss?: (id: string | undefined) => void;
  onInputChange: (value: string) => void;
  onSend: () => void;
}

export interface ModelPlaygroundModelContextValue {
  isModelDetailsError: boolean;
  isModelDetailsLoading: boolean;
  modelDetails?: InferenceModel;
  onModelChange: (model: string) => void;
  selectedModel: string;
}

export interface ModelPlaygroundOutputContextValue {
  credentialStatus?: string;
  isLoading: boolean;
  messages: Message[];
  streamingMessageId: null | string;
}

// Split contexts keep unrelated updates from forcing all Model Playground
// consumers to rerender on each keystroke, model change, or stream update.
export const ModelPlaygroundInputContext =
  React.createContext<ModelPlaygroundInputContextValue>({
    attachments: [],
    canAttachImages: false,
    imageError: null,
    inputValue: '',
    isLoading: false,
    onAttachmentAdd: () => undefined,
    onAttachmentRemove: () => undefined,
    onCancel: () => undefined,
    onClearMessages: () => undefined,
    onInputChange: () => undefined,
    onSend: () => undefined,
  });

export const ModelPlaygroundModelContext =
  React.createContext<ModelPlaygroundModelContextValue>({
    isModelDetailsError: false,
    isModelDetailsLoading: false,
    modelDetails: undefined,
    onModelChange: () => undefined,
    selectedModel: 'qwen3-8b',
  });

export const ModelPlaygroundOutputContext =
  React.createContext<ModelPlaygroundOutputContextValue>({
    isLoading: false,
    messages: [],
    streamingMessageId: null,
  });

export interface ModelPlaygroundOptionsContextValue {
  onSettingsChange: (patch: Partial<PlaygroundSettings>) => void;
  settings: PlaygroundSettings;
}

export const ModelPlaygroundOptionsContext =
  React.createContext<ModelPlaygroundOptionsContextValue>({
    onSettingsChange: () => undefined,
    settings: INITIAL_PLAYGROUND_SETTINGS,
  });
