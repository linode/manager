import { server } from 'src/mocks/testServer';

import { createChatCompletion } from './inferencePlatform';
import { mockModels } from './mockInferenceModels';

import type { ChatResponseBody } from '@linode/api-v4';
import type { MockState } from 'src/mocks/types';

const image = {
  image_url: { url: 'data:image/png;base64,aGVsbG8=' },
  type: 'image_url',
};

describe('inference chat mock', () => {
  beforeEach(() => {
    const schedule = globalThis.setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(
      (callback, delay, ...args) =>
        schedule(callback, delay === 3000 ? 0 : delay, ...args)
    );
    server.use(...createChatCompletion({} as MockState));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    {
      content: 'Explain serverless inference',
      expected: 'Serverless inference is a great choice',
    },
    {
      content: [{ text: 'Explain serverless inference', type: 'text' }],
      expected: 'Serverless inference is a great choice',
    },
    {
      content: [{ text: 'Compare these images', type: 'text' }, image, image],
      expected: 'Received 2 image attachments',
      prompt: 'Your prompt: Compare these images',
    },
    {
      content: [image],
      expected: 'Received 1 image attachment.',
      prompt: 'No text prompt was provided.',
    },
  ])('handles $expected', async ({ content, expected, prompt }) => {
    const response = await fetch(
      'https://inference.example.test/chat/completions',
      {
        body: JSON.stringify({
          messages: [
            { content: [image], role: 'user' },
            { content: 'Previous response', role: 'assistant' },
            { content, role: 'user' },
          ],
          model: 'gemma-4-26b-a4b-it',
        }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      }
    );
    expect(response.status).toBe(200);
    const result: ChatResponseBody = await response.json();
    const responseContent = result.choices[0].message.content;
    expect(responseContent).toContain(expected);
    if (prompt) {
      expect(responseContent).toContain(prompt);
      expect(responseContent).toContain('Simulated image response');
      expect(responseContent).toContain(
        'This mock does not analyze image contents.'
      );
      expect(responseContent).not.toContain(image.image_url.url);
    }
  });
});

it('advertises Gemma image input without enabling text-only Qwen models', () => {
  expect(
    mockModels.find((model) => model.id === 'gemma-4-26b-a4b-it')?.modalities
      .input
  ).toEqual(['text', 'image']);
  expect(
    mockModels.find((model) => model.id === 'qwen3-8b')?.modalities.input
  ).toEqual(['text']);
});
