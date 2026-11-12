import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useContext } from 'react';

import {
  ModelPlaygroundAccessContext,
  ModelPlaygroundInputContext,
  ModelPlaygroundModelContext,
  ModelPlaygroundOptionsContext,
  ModelPlaygroundOutputContext,
} from './ModelPlaygroundContext';
import { ModelPlaygroundOptionsProvider } from './ModelPlaygroundOptionsProvider';
import { ModelPlaygroundProvider } from './ModelPlaygroundProvider';

const mocks = vi.hoisted(() => ({
  allowed: true,
  cancel: vi.fn(),
  checking: false,
  credential: vi.fn(),
  error: false,
  mockChat: vi.fn(),
  mockEnabled: false,
  navigate: vi.fn(),
  request: vi.fn(),
  stream: vi.fn(),
}));

vi.mock('@linode/api-v4', () => ({ createChatCompletion: mocks.mockChat }));
vi.mock('@linode/queries', () => ({
  useInferenceModelDetailQuery: () => ({ data: null }),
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
vi.mock('../inferenceService', () => ({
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
      <button onClick={() => options.onSettingsChange({ stream: true })}>
        Streaming
      </button>
      <button onClick={() => model.onModelChange('other-model')}>Model</button>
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
      <output aria-label="error">{access.credentialError}</output>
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

beforeEach(() => {
  vi.clearAllMocks();
  mocks.allowed = true;
  mocks.checking = false;
  mocks.error = false;
  mocks.mockEnabled = false;
  mocks.credential.mockResolvedValue('test-key');
  mocks.stream.mockResolvedValue(undefined);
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
  mocks.allowed = false;
  view.rerender(<Playground />);
  expect(mocks.cancel).toHaveBeenCalledOnce();
  expect(readOutput('messages')).toHaveTextContent('draft prompt');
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
