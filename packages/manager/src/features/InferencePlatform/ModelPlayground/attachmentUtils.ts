import type {
  InferenceChatMessage,
  InferenceChatMessageContentPart,
} from '../inferenceService';
import type { Message } from './ModelPlaygroundContext';
import type { InferenceModel } from '@linode/api-v4';

export const ACCEPTED_IMAGE_TYPES: readonly string[] = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
];

export const MAX_IMAGE_SIZE_BYTES = 5_000_000;

export const supportsImageInput = (model?: InferenceModel): boolean =>
  model?.modalities?.input?.includes('image') ?? false;

export const validateImageFiles = (files: File[]) => {
  const accepted: File[] = [];
  const errors: string[] = [];
  for (const file of files) {
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      errors.push(
        `${file.name} is not a supported image type. Use PNG, JPEG, or WEBP.`
      );
    } else if (file.size > MAX_IMAGE_SIZE_BYTES) {
      errors.push(
        `${file.name} exceeds the playground's 5 MB image size limit.`
      );
    } else {
      accepted.push(file);
    }
  }
  return { accepted, errors };
};

const dataUriCache = new WeakMap<File, Promise<string>>();

export const fileToDataUri = (file: File): Promise<string> => {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return Promise.reject(new Error(`${file.name} is not a supported image.`));
  }
  const cached = dataUriCache.get(file);
  if (cached) return cached;
  const dataUri = new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onabort = () =>
      reject(new Error(`Reading ${file.name} was cancelled.`));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error(`Could not encode ${file.name}.`));
        return;
      }
      resolve(reader.result);
    };
    reader.readAsDataURL(file);
  });
  dataUriCache.set(file, dataUri);
  dataUri.catch(() => dataUriCache.delete(file));
  return dataUri;
};

export const toInferenceChatMessage = async (
  message: Message
): Promise<InferenceChatMessage> => {
  if (message.role === 'assistant' || !message.attachments?.length) {
    return { content: message.content, role: message.role };
  }
  const imageUrls = await Promise.all(
    message.attachments.map(({ file }) => fileToDataUri(file))
  );
  const content: InferenceChatMessageContentPart[] = imageUrls.map((url) => ({
    image_url: { url },
    type: 'image_url',
  }));
  if (message.content) content.push({ text: message.content, type: 'text' });
  return { content, role: message.role };
};
