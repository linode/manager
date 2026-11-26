import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useContext } from 'react';

import { fileToDataUri } from './attachmentUtils';
import {
  ModelPlaygroundAccessContext,
  ModelPlaygroundInputContext,
  ModelPlaygroundModelContext,
  ModelPlaygroundOptionsContext,
  ModelPlaygroundOutputContext,
} from './ModelPlaygroundContext';
import { ModelPlaygroundOptionsProvider } from './ModelPlaygroundOptionsProvider';
import { ModelPlaygroundProvider } from './ModelPlaygroundProvider';

import type { Message } from './ModelPlaygroundContext';
import type { InferenceModel } from '@linode/api-v4';

const mocks = vi.hoisted(() => ({
  allowed: true,
  cancel: vi.fn(),
  checking: false,
  createObjectURL: vi.fn(),
  credential: vi.fn(),
  error: false,
  mockChat: vi.fn(),
  mockEnabled: false,
  modelDetails: {} as Record<string, Pick<InferenceModel, 'id' | 'modalities'>>,
  navigate: vi.fn(),
  request: vi.fn(),
  revokeObjectURL: vi.fn(),
  stream: vi.fn(),
}));

vi.mock('@linode/api-v4', () => ({ createChatCompletion: mocks.mockChat }));
vi.mock('@linode/queries', () => ({
  useInferenceModelDetailQuery: (model: string) => ({
    data: mocks.modelDetails[model],
    isError: false,
    isLoading: false,
  }),
  useProfile: () => ({ data: { username: 'test-user' } }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mocks.navigate,
  useSearch: () => ({ model: 'test-model' }),
}));
vi.mock('src/hooks/useFlags', () => ({
  useFlags: () => ({ inferencePlatform2026Beta: true }),
}));
vi.mock('src/dev-tools/utils', () => ({
  getExtraPresets: () =>
    mocks.mockEnabled ? ['inferencePlatform:chat-completions'] : [],
  get isMSWEnabled() {
    return mocks.mockEnabled;
  },
}));
vi.mock('src/mocks/presets/crud/handlers/mockInferenceModels', () => ({
  getInferenceParameters: vi.fn(),
  mockModels: [],
}));
vi.mock('../hooks/useInferenceApiKeyPermissions', () => ({
  useInferencePlaygroundKeyAuthorization: () => ({
    authorizeRotation: vi.fn(),
    canCreatePlayground: mocks.allowed,
    permissions: {
      can: () => mocks.allowed,
      isChecking: mocks.checking,
      isError: mocks.error,
      refetch: vi.fn(),
    },
  }),
}));
vi.mock('../hooks/useInferenceStream', () => ({
  useInferenceStream: () => ({ cancel: mocks.cancel, stream: mocks.stream }),
}));
vi.mock('../playgroundKeyService', () => ({
  getOrCreatePlaygroundKey: mocks.credential,
}));
vi.mock('../inferenceService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../inferenceService')>()),
  INFERENCE_REQUEST_TIMEOUT_MS: 120000,
  requestInferenceChatCompletion: mocks.request,
}));

const Consumer = () => {
  const input = useContext(ModelPlaygroundInputContext);
  const model = useContext(ModelPlaygroundModelContext);
  const options = useContext(ModelPlaygroundOptionsContext);
  const output = useContext(ModelPlaygroundOutputContext);
  const access = useContext(ModelPlaygroundAccessContext);
  return (
    <>
      <button onClick={() => input.onInputChange('draft prompt')}>Draft</button>
      <button onClick={input.onSend}>Send</button>
      <button onClick={input.onCancel}>Cancel</button>
      <button onClick={() => input.onImageErrorDismiss?.(input.imageErrorId)}>
        Dismiss input error
      </button>
      <button
        onClick={() =>
          input.onAttachmentAdd([
            new File(['video'], 'clip.mp4', { type: 'video/mp4' }),
          ])
        }
      >
        Unsupported attachment
      </button>
      <button
        onClick={() =>
          input.onAttachmentAdd([
            new File(['image bytes'], 'photo.png', { type: 'image/png' }),
          ])
        }
      >
        Attach
      </button>
      <button
        onClick={() => input.onAttachmentRemove(input.attachments[0]?.id)}
      >
        Remove
      </button>
      <button onClick={input.onClearMessages}>Clear</button>
      <button onClick={() => options.onSettingsChange({ stream: true })}>
        Streaming
      </button>
      <button onClick={() => model.onModelChange('other-model')}>Model</button>
      <button onClick={() => model.onModelChange(model.selectedModel)}>
        Same Model
      </button>
      <button onClick={() => model.onModelChange('text-model')}>
        Text Model
      </button>
      <button
        onClick={() => options.onSettingsChange({ seed: 42, stream: false })}
      >
        Settings
      </button>
      <output aria-label="draft">{input.inputValue}</output>
      <output aria-label="model">{model.selectedModel}</output>
      <output aria-label="seed">{options.settings.seed}</output>
      <output aria-label="loading">{String(input.isLoading)}</output>
      <output aria-label="credential-status">{output.credentialStatus}</output>
      <output aria-label="messages">{JSON.stringify(output.messages)}</output>
      <output aria-label="attachments">
        {JSON.stringify(input.attachments)}
      </output>
      <output aria-label="can-attach">{String(input.canAttachImages)}</output>
      <output aria-label="streaming-message">
        {output.streamingMessageId}
      </output>
      <output aria-label="error">{access.credentialError}</output>
      <output aria-label="image-error">{input.imageError}</output>
      <output aria-label="image-error-id">{input.imageErrorId}</output>
    </>
  );
};

const Playground = () => (
  <ModelPlaygroundOptionsProvider>
    <ModelPlaygroundProvider>
      <Consumer />
    </ModelPlaygroundProvider>
  </ModelPlaygroundOptionsProvider>
);

const readOutput = (name: string) => screen.getByRole('status', { name });
const click = (name: string) =>
  userEvent.setup().click(screen.getByRole('button', { name }));
const readMessages = (): Message[] =>
  JSON.parse(readOutput('messages').textContent ?? '[]');
const encodedImage = {
  image_url: { url: 'data:image/png;base64,aW1hZ2UgYnl0ZXM=' },
  type: 'image_url',
};
const completeStream = (callIndex = 0) => {
  const callbacks = mocks.stream.mock.calls[callIndex][3];
  act(() => {
    callbacks.onStart(`assistant-${callIndex}`, 100);
    callbacks.onChunk(`assistant-${callIndex}`, { content: 'Hello' });
    callbacks.onComplete(`assistant-${callIndex}`, { content: 'Hello' });
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.allowed = true;
  mocks.checking = false;
  mocks.error = false;
  mocks.mockEnabled = false;
  mocks.modelDetails = {
    'other-model': {
      id: 'other-model',
      modalities: { input: ['text', 'image'], output: ['text'] },
    },
    'test-model': {
      id: 'test-model',
      modalities: { input: ['text', 'image'], output: ['text'] },
    },
    'text-model': {
      id: 'text-model',
      modalities: { input: ['text'], output: ['text'] },
    },
  };
  mocks.createObjectURL.mockImplementation(
    () => `blob:preview-${mocks.createObjectURL.mock.calls.length}`
  );
  vi.stubGlobal(
    'URL',
    Object.assign(class extends URL {}, {
      createObjectURL: mocks.createObjectURL,
      revokeObjectURL: mocks.revokeObjectURL,
    })
  );
  mocks.credential.mockResolvedValue('test-key');
  mocks.stream.mockResolvedValue(undefined);
});

afterEach(() => vi.unstubAllGlobals());

it('gives repeated errors a fresh banner identity and clears the dismissed error', () => {
  render(<Playground />);
  const attach = screen.getByRole('button', {
    name: 'Unsupported attachment',
  });
  fireEvent.click(attach);
  const firstId = readOutput('image-error-id').textContent;
  expect(firstId).toBeTruthy();
  fireEvent.click(attach);
  expect(readOutput('image-error-id').textContent).not.toBe(firstId);
  expect(readOutput('image-error')).toHaveTextContent('not a supported');
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss input error' }));
  expect(readOutput('image-error')).toBeEmptyDOMElement();
});

it.each(['streaming', 'nonstreaming'])(
  'blocks oversized UTF-8 conversation history in %s without clearing the draft',
  async (mode) => {
    const largeResponse = '\u20ac'.repeat(2_666_667);
    mocks.request.mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: largeResponse } }] }),
        { headers: { 'content-type': 'application/json' } }
      )
    );
    render(<Playground />);
    if (mode === 'streaming') await click('Streaming');
    await click('Draft');
    await click('Send');
    const request = mode === 'streaming' ? mocks.stream : mocks.request;
    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    if (mode === 'streaming') {
      const callbacks = mocks.stream.mock.calls[0][3];
      act(() => {
        callbacks.onStart('large-response', 100);
        callbacks.onComplete('large-response', { content: largeResponse });
      });
    }
    await waitFor(() =>
      expect(readOutput('loading')).toHaveTextContent('false')
    );
    await click('Draft');
    await click('Attach');
    const messagesBefore = readOutput('messages').textContent;
    const attachmentsBefore = readOutput('attachments').textContent;
    await click('Send');
    await waitFor(() =>
      expect(readOutput('image-error')).toHaveTextContent(
        'This conversation exceeds the 8 MB request size limit.'
      )
    );
    expect(request).toHaveBeenCalledOnce();
    expect(readOutput('loading')).toHaveTextContent('false');
    expect(readOutput('draft')).toHaveTextContent('draft prompt');
    expect(readOutput('messages').textContent).toBe(messagesBefore);
    expect(readOutput('attachments').textContent).toBe(attachmentsBefore);
    expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
    await click('Clear');
    expect(readOutput('image-error')).toBeEmptyDOMElement();
  }
);

it.each(['streaming', 'nonstreaming'])(
  'sends an image-only prompt through %s with real file encoding',
  async (mode) => {
    mocks.request.mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'Hello' } }] }),
        { headers: { 'content-type': 'application/json' } }
      )
    );
    render(<Playground />);
    if (mode === 'streaming') await click('Streaming');
    await click('Attach');
    const attachment = JSON.parse(
      readOutput('attachments').textContent ?? '[]'
    )[0];
    await click('Send');
    const request = mode === 'streaming' ? mocks.stream : mocks.request;
    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    expect(request.mock.calls[0].slice(0, 3)).toEqual([
      [{ content: [encodedImage], role: 'user' }],
      'test-model',
      'test-key',
    ]);
    if (mode === 'streaming') completeStream();
    await waitFor(() =>
      expect(readOutput('loading')).toHaveTextContent('false')
    );
    expect(readMessages()[0]).toMatchObject({
      attachments: [attachment],
      content: '',
      role: 'user',
    });
    expect(readOutput('attachments')).toHaveTextContent('[]');
    expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
  }
);

it('encodes images before text and retains the image in later conversation turns', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Attach');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  const firstUser = {
    content: [encodedImage, { text: 'draft prompt', type: 'text' }],
    role: 'user',
  };
  expect(mocks.stream.mock.calls[0][0]).toEqual([firstUser]);
  completeStream();
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledTimes(2));
  expect(mocks.stream.mock.calls[1][0]).toEqual([
    firstUser,
    { content: 'Hello', role: 'assistant' },
    { content: 'draft prompt', role: 'user' },
  ]);
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
});

it('revokes a removed pending preview without clearing the draft', async () => {
  render(<Playground />);
  await click('Draft');
  await click('Attach');
  await click('Remove');
  expect(readOutput('attachments')).toHaveTextContent('[]');
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(mocks.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
    'blob:preview-1'
  );
});

it.each(['clear', 'unmount'])(
  'retains a submitted preview until %s and revokes it only once',
  async (cleanup) => {
    const view = render(<Playground />);
    await click('Streaming');
    await click('Attach');
    await click('Send');
    await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
    completeStream();
    await click('Draft');
    expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
    if (cleanup === 'clear') {
      await click('Clear');
      expect(readMessages()).toEqual([]);
      expect(readOutput('attachments')).toHaveTextContent('[]');
      expect(readOutput('draft')).toHaveTextContent('draft prompt');
      expect(mocks.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
        'blob:preview-1'
      );
    }
    view.unmount();
    expect(mocks.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
      'blob:preview-1'
    );
  }
);

it('clears conversation on an actual model change and ignores all late stream callbacks', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Attach');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  const staleCallbacks = mocks.stream.mock.calls[0][3];
  act(() => staleCallbacks.onStart('old-assistant', 100));
  await click('Draft');
  await click('Model');
  expect(mocks.cancel).toHaveBeenCalledOnce();
  expect(readMessages()).toEqual([]);
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('loading')).toHaveTextContent('false');
  expect(readOutput('streaming-message')).toBeEmptyDOMElement();
  expect(mocks.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
    'blob:preview-1'
  );
  await click('Streaming');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledTimes(2));
  const currentMessages = readMessages();
  for (const callback of [
    () => staleCallbacks.onStart('late-assistant', 200),
    () => staleCallbacks.onChunk('old-assistant', { content: 'late chunk' }),
    () =>
      staleCallbacks.onComplete('old-assistant', { content: 'late complete' }),
    () => staleCallbacks.onError('old-assistant', 'late error'),
  ]) {
    act(callback);
    expect(readMessages()).toEqual(currentMessages);
    expect(readOutput('loading')).toHaveTextContent('true');
    expect(readOutput('streaming-message')).toBeEmptyDOMElement();
    expect(readOutput('error')).toBeEmptyDOMElement();
  }
  completeStream(1);
});

it('invalidates pending credentials on a model change while preserving the draft and pending image', async () => {
  let resolveCredential!: (key: string) => void;
  mocks.credential.mockReturnValue(
    new Promise<string>((resolve) => {
      resolveCredential = resolve;
    })
  );
  render(<Playground />);
  await click('Attach');
  await click('Draft');
  const pending = readOutput('attachments').textContent;
  await click('Send');
  expect(readOutput('credential-status')).not.toBeEmptyDOMElement();
  await click('Model');
  await act(async () => resolveCredential('old-model-key'));
  expect(mocks.stream).not.toHaveBeenCalled();
  expect(mocks.request).not.toHaveBeenCalled();
  expect(readMessages()).toEqual([]);
  expect(readOutput('loading')).toHaveTextContent('false');
  expect(readOutput('credential-status')).toBeEmptyDOMElement();
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('attachments').textContent).toBe(pending);
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
});

it('keeps the conversation, draft, and pending preview when the same model is selected', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Attach');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  completeStream();
  await click('Attach');
  await click('Draft');
  const conversation = readMessages();
  const pending = readOutput('attachments').textContent;
  await click('Same Model');
  expect(readMessages()).toEqual(conversation);
  expect(readOutput('attachments').textContent).toBe(pending);
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(mocks.cancel).not.toHaveBeenCalled();
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
});

it('preserves pending images for an image-capable switch but removes them for a text-only switch', async () => {
  render(<Playground />);
  await click('Attach');
  await click('Draft');
  const pending = readOutput('attachments').textContent;
  await click('Model');
  expect(readOutput('can-attach')).toHaveTextContent('true');
  expect(readOutput('attachments').textContent).toBe(pending);
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
  await click('Text Model');
  expect(readOutput('can-attach')).toHaveTextContent('false');
  expect(readOutput('attachments')).toHaveTextContent('[]');
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(mocks.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
    'blob:preview-1'
  );
});

it('restores a rejected image prompt and resends without a duplicate user message', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  completeStream();
  const priorConversation = readMessages();
  await click('Attach');
  await click('Draft');
  const pending = readOutput('attachments').textContent;
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledTimes(2));
  const callbacks = mocks.stream.mock.calls[1][3];
  act(() => {
    callbacks.onStart('rejected-assistant', 200);
    callbacks.onError('rejected-assistant', 'Image request rejected');
  });
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('attachments').textContent).toBe(pending);
  expect(readOutput('loading')).toHaveTextContent('false');
  expect(readMessages().filter(({ role }) => role === 'user')).toEqual(
    priorConversation.filter(({ role }) => role === 'user')
  );
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledTimes(3));
  expect(mocks.stream.mock.calls[2][0]).toEqual([
    { content: 'draft prompt', role: 'user' },
    { content: 'Hello', role: 'assistant' },
    {
      content: [encodedImage, { text: 'draft prompt', type: 'text' }],
      role: 'user',
    },
  ]);
  expect(readMessages().filter(({ role }) => role === 'user')).toHaveLength(2);
  completeStream(2);
});

it('restores a nonstreaming rejected image draft and resends without duplication', async () => {
  mocks.request.mockRejectedValueOnce(new Error('Image request rejected'));
  render(<Playground />);
  await click('Settings');
  await click('Attach');
  await click('Draft');
  const pending = readOutput('attachments').textContent;
  await click('Send');
  await waitFor(() => expect(readOutput('loading')).toHaveTextContent('false'));
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('attachments').textContent).toBe(pending);
  expect(readMessages().some(({ role }) => role === 'user')).toBe(false);
  expect(readMessages().at(-1)?.error).toBeTruthy();
  expect(mocks.revokeObjectURL).not.toHaveBeenCalled();
  mocks.request.mockResolvedValueOnce(
    new Response(
      JSON.stringify({ choices: [{ message: { content: 'Hello' } }] }),
      { headers: { 'content-type': 'application/json' } }
    )
  );
  await click('Send');
  await waitFor(() => expect(readOutput('loading')).toHaveTextContent('false'));
  expect(mocks.request).toHaveBeenCalledTimes(2);
  expect(mocks.request.mock.calls[1][0]).toEqual([
    {
      content: [encodedImage, { text: 'draft prompt', type: 'text' }],
      role: 'user',
    },
  ]);
  expect(readMessages().filter(({ role }) => role === 'user')).toHaveLength(1);
  expect(readOutput('attachments')).toHaveTextContent('[]');
});

it('ignores image encoding that finishes after a model switch', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Attach');
  await click('Draft');
  const file = mocks.createObjectURL.mock.calls[0][0] as File;
  await act(async () => {
    const encoding = fileToDataUri(file);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await Promise.resolve();
    fireEvent.click(screen.getByRole('button', { name: 'Model' }));
    await encoding;
  });
  expect(mocks.credential).toHaveBeenCalledOnce();
  expect(mocks.stream).not.toHaveBeenCalled();
  expect(mocks.request).not.toHaveBeenCalled();
  expect(readMessages()).toEqual([]);
  expect(readOutput('model')).toHaveTextContent('other-model');
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('attachments')).not.toHaveTextContent('[]');
  expect(readOutput('loading')).toHaveTextContent('false');
});

it.each(['checking', 'error', 'denied'])(
  'allows model selection but guards settings and requests while access is %s, including MSW',
  async (state) => {
    const view = render(<Playground />);
    await click('Draft');
    mocks.checking = state === 'checking';
    mocks.error = state === 'error';
    mocks.allowed = false;
    mocks.mockEnabled = true;
    view.rerender(<Playground />);
    await click('Send');
    await click('Model');
    await click('Settings');
    expect(readOutput('draft')).toHaveTextContent('draft prompt');
    expect(readOutput('messages')).toHaveTextContent('[]');
    expect(readOutput('loading')).toHaveTextContent('false');
    expect(readOutput('model')).toHaveTextContent('other-model');
    expect(readOutput('seed')).toBeEmptyDOMElement();
    expect(mocks.credential).not.toHaveBeenCalled();
    expect(mocks.mockChat).not.toHaveBeenCalled();
    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({
      search: expect.any(Function),
      to: '/inference-platform/model-playground',
    });
  }
);

it('keeps cached Playground access usable after a permission refresh fails', async () => {
  const view = render(<Playground />);
  await click('Draft');
  mocks.error = true;
  view.rerender(<Playground />);
  await click('Settings');
  await click('Streaming');
  await click('Send');
  expect(readOutput('seed')).not.toBeEmptyDOMElement();
  expect(mocks.credential).toHaveBeenCalledOnce();
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
});

it('does not send or clear the draft after access is lost during credential lookup, even if restored', async () => {
  let resolveCredential!: (key: string) => void;
  mocks.credential.mockReturnValue(
    new Promise<string>((resolve) => {
      resolveCredential = resolve;
    })
  );
  const view = render(<Playground />);
  await click('Draft');
  await click('Send');
  mocks.allowed = false;
  view.rerender(<Playground />);
  mocks.allowed = true;
  view.rerender(<Playground />);
  await act(async () => {
    resolveCredential('secret-key');
  });
  expect(mocks.stream).not.toHaveBeenCalled();
  expect(mocks.request).not.toHaveBeenCalled();
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('messages')).toHaveTextContent('[]');
});

it('sends only the retry when a cancelled prompt shares pending credential preparation', async () => {
  let resolveCredential!: (key: string) => void;
  const credential = new Promise<string>((resolve) => {
    resolveCredential = resolve;
  });
  mocks.credential.mockReturnValue(credential);
  render(<Playground />);
  await click('Draft');
  await click('Streaming');
  await click('Send');
  await click('Cancel');
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  await click('Send');
  await act(async () => {
    resolveCredential('shared-key');
  });
  expect(mocks.stream).toHaveBeenCalledOnce();
  expect(mocks.stream.mock.calls[0][2]).toBe('shared-key');
  expect(JSON.parse(readOutput('messages').textContent ?? '[]')).toHaveLength(
    1
  );
  expect(readOutput('draft')).toBeEmptyDOMElement();
});

it('reports an actionable credential error without exposing the rejection or clearing the draft', async () => {
  mocks.credential.mockRejectedValue([{ reason: 'sensitive-key-material' }]);
  render(<Playground />);
  await click('Draft');
  await click('Send');
  await waitFor(() =>
    expect(readOutput('error')).toHaveTextContent('Retry your prompt')
  );
  expect(readOutput('error')).not.toHaveTextContent('sensitive-key-material');
  expect(readOutput('draft')).toHaveTextContent('draft prompt');
  expect(readOutput('loading')).toHaveTextContent('false');
});

it('shows credential progress only until the model request begins', async () => {
  let resolveCredential!: (key: string) => void;
  let reportProgress!: (message: string) => void;
  mocks.credential.mockImplementation(
    (_username, _authorization, onStatusChange) => {
      reportProgress = onStatusChange;
      return new Promise<string>((resolve) => {
        resolveCredential = resolve;
      });
    }
  );
  render(<Playground />);
  await click('Streaming');
  await click('Draft');
  await click('Send');
  expect(readOutput('credential-status')).toHaveTextContent(
    'Preparing your Playground API key'
  );
  act(() => reportProgress('Creating your Playground API key...'));
  expect(readOutput('credential-status')).toHaveTextContent(
    'Creating your Playground API key'
  );
  expect(mocks.stream).not.toHaveBeenCalled();
  await act(async () => resolveCredential('test-key'));
  expect(mocks.stream).toHaveBeenCalledOnce();
  expect(readOutput('credential-status')).toBeEmptyDOMElement();
});

it.each(['failure', 'cancel', 'permission loss'])(
  'clears credential progress on %s',
  async (outcome) => {
    let rejectCredential!: (error: Error) => void;
    mocks.credential.mockImplementation(
      () =>
        new Promise<string>((_resolve, reject) => {
          rejectCredential = reject;
        })
    );
    const view = render(<Playground />);
    await click('Draft');
    await click('Send');
    expect(readOutput('credential-status')).not.toBeEmptyDOMElement();
    if (outcome === 'cancel') await click('Cancel');
    if (outcome === 'permission loss') {
      mocks.allowed = false;
      view.rerender(<Playground />);
    }
    await act(async () => rejectCredential(new Error('Preparation failed')));
    expect(readOutput('credential-status')).toBeEmptyDOMElement();
    expect(readOutput('loading')).toHaveTextContent('false');
  }
);

it('settles loading after a successful streamed response', async () => {
  mocks.stream.mockImplementation(
    async (_messages, _model, _key, callbacks) => {
      callbacks.onStart('assistant-success', Date.now());
      callbacks.onChunk('assistant-success', { content: 'Hello' });
      callbacks.onComplete('assistant-success', { content: 'Hello' });
    }
  );
  render(<Playground />);
  await click('Streaming');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  expect(readOutput('messages')).toHaveTextContent('Hello');
  expect(readOutput('loading')).toHaveTextContent('false');
});

it('marks a stopped stream cancelled and ignores its late completion', async () => {
  render(<Playground />);
  await click('Streaming');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  const callbacks = mocks.stream.mock.calls[0][3];
  act(() => {
    callbacks.onStart('stopped-assistant', Date.now());
    callbacks.onChunk('stopped-assistant', { content: 'Partial answer' });
  });
  mocks.cancel.mockImplementationOnce(() =>
    callbacks.onComplete(
      'stopped-assistant',
      {
        content: 'Partial answer with buffered tail',
        thinking: 'Buffered reasoning',
      },
      { cancelled: true, durationMs: 10 }
    )
  );
  await click('Cancel');
  const messages = JSON.parse(readOutput('messages').textContent ?? '[]');
  expect(messages.at(-1)).toMatchObject({
    content: 'Partial answer with buffered tail',
    thinking: 'Buffered reasoning',
    metadata: { cancelled: true, durationMs: expect.any(Number) },
  });
  expect(readOutput('loading')).toHaveTextContent('false');
  expect(readOutput('streaming-message')).toBeEmptyDOMElement();
  act(() =>
    callbacks.onComplete('stopped-assistant', { content: 'Late answer' })
  );
  expect(JSON.parse(readOutput('messages').textContent ?? '[]')).toEqual(
    messages
  );
});

it('settles loading after a successful nonstreamed response', async () => {
  mocks.request.mockResolvedValue(
    new Response(
      JSON.stringify({
        choices: [{ message: { content: 'Hello' } }],
      }),
      { headers: { 'content-type': 'application/json' } }
    )
  );
  render(<Playground />);
  await click('Settings');
  await click('Draft');
  await click('Send');
  await waitFor(() =>
    expect(readOutput('messages')).toHaveTextContent('Hello')
  );
  expect(readOutput('loading')).toHaveTextContent('false');
});

it('cancels streaming on permission loss and preserves the conversation', async () => {
  const view = render(<Playground />);
  await click('Streaming');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.stream).toHaveBeenCalledOnce());
  const callbacks = mocks.stream.mock.calls[0][3];
  act(() => {
    callbacks.onStart('permission-assistant', Date.now());
    callbacks.onChunk('permission-assistant', { content: 'A' });
  });
  mocks.cancel.mockImplementationOnce(() =>
    callbacks.onComplete(
      'permission-assistant',
      { content: 'AB', thinking: 'Buffered reasoning' },
      { cancelled: true, completionTokens: 2, durationMs: 10, promptTokens: 5 }
    )
  );
  mocks.allowed = false;
  view.rerender(<Playground />);
  expect(mocks.cancel).toHaveBeenCalledOnce();
  expect(readOutput('messages')).toHaveTextContent('draft prompt');
  const messages = JSON.parse(readOutput('messages').textContent ?? '[]');
  expect(messages.at(-1)).toMatchObject({
    content: 'AB',
    thinking: 'Buffered reasoning',
    metadata: { cancelled: true, completionTokens: 2, promptTokens: 5 },
  });
  act(() =>
    callbacks.onComplete(
      'permission-assistant',
      { content: 'Late answer' },
      { cancelled: true, durationMs: 20 }
    )
  );
  expect(JSON.parse(readOutput('messages').textContent ?? '[]')).toEqual(
    messages
  );
  expect(readOutput('loading')).toHaveTextContent('false');
});

it('aborts nonstreaming on permission loss and preserves prior messages', async () => {
  let signal: AbortSignal | undefined;
  mocks.request.mockImplementation(
    (_messages, _model, _key, _options, requestSignal: AbortSignal) => {
      signal = requestSignal;
      return new Promise((_resolve, reject) => {
        requestSignal.addEventListener('abort', () =>
          reject(new Error('aborted'))
        );
      });
    }
  );
  const view = render(<Playground />);
  await click('Settings');
  await click('Draft');
  await click('Send');
  await waitFor(() => expect(mocks.request).toHaveBeenCalledOnce());
  mocks.allowed = false;
  view.rerender(<Playground />);
  expect(signal?.aborted).toBe(true);
  expect(readOutput('messages')).toHaveTextContent('draft prompt');
  expect(readOutput('loading')).toHaveTextContent('false');
});
