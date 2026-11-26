import {
  fileToDataUri,
  supportsImageInput,
  toInferenceChatMessage,
  validateImageFiles,
} from './attachmentUtils';

import type { Attachment } from './ModelPlaygroundContext';
import type { InferenceModel } from '@linode/api-v4';

const file = new File(['pixels'], 'photo.png', { type: 'image/png' });
const attachment: Attachment = {
  file,
  id: 'image',
  name: file.name,
  previewUrl: 'blob:preview',
};

it('requires an explicit image input capability', () => {
  expect(supportsImageInput()).toBe(false);
  expect(
    supportsImageInput({ modalities: { input: ['text'] } } as InferenceModel)
  ).toBe(false);
  expect(
    supportsImageInput({
      modalities: { input: ['text', 'image'] },
    } as InferenceModel)
  ).toBe(true);
});

it('accepts PNG, JPEG, and WEBP and reports unsupported files', () => {
  const jpeg = new File([], 'photo.jpg', { type: 'image/jpeg' });
  const webp = new File([], 'photo.webp', { type: 'image/webp' });
  const result = validateImageFiles([
    file,
    jpeg,
    webp,
    new File([], 'photo.gif', { type: 'image/gif' }),
  ]);
  expect(result.accepted).toEqual([file, jpeg, webp]);
  expect(result.errors).toEqual([
    'photo.gif is not a supported image type. Use PNG, JPEG, or WEBP.',
  ]);
});

it('encodes a local image and rejects unsupported files', async () => {
  await expect(fileToDataUri(file)).resolves.toBe(
    'data:image/png;base64,cGl4ZWxz'
  );
  await expect(
    fileToDataUri(new File([], 'text.txt', { type: 'text/plain' }))
  ).rejects.toThrow('not a supported image');
});

it('limits each image to 5 MB without limiting the combined attachment size', () => {
  const atLimit = new File([new Uint8Array(5_000_000)], 'large.png', {
    type: 'image/png',
  });
  const anotherAtLimit = new File([new Uint8Array(5_000_000)], 'large.webp', {
    type: 'image/webp',
  });
  const oversized = new File([new Uint8Array(5_000_001)], 'oversized.jpg', {
    type: 'image/jpeg',
  });

  const result = validateImageFiles([atLimit, oversized, anotherAtLimit]);

  expect(result.accepted).toEqual([atLimit, anotherAtLimit]);
  expect(result.errors).toEqual([
    "oversized.jpg exceeds the playground's 5 MB image size limit.",
  ]);
});

it('keeps text-only and assistant messages as strings', async () => {
  await expect(
    toInferenceChatMessage({ content: 'Hello', id: 'user', role: 'user' })
  ).resolves.toEqual({ content: 'Hello', role: 'user' });
  await expect(
    toInferenceChatMessage({
      attachments: [attachment],
      content: 'Answer',
      id: 'assistant',
      role: 'assistant',
    })
  ).resolves.toEqual({ content: 'Answer', role: 'assistant' });
});

it.each(['Describe this', ''])(
  'serializes images before optional text: %s',
  async (text) => {
    const result = await toInferenceChatMessage({
      attachments: [attachment],
      content: text,
      id: 'user',
      role: 'user',
    });
    expect(result.content).toEqual([
      {
        image_url: { url: 'data:image/png;base64,cGl4ZWxz' },
        type: 'image_url',
      },
      ...(text ? [{ text, type: 'text' }] : []),
    ]);
  }
);
