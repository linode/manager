import { fireEvent, screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { InputBox } from './InputBox';
import {
  ModelPlaygroundAccessContext,
  ModelPlaygroundInputContext,
  ModelPlaygroundModelContext,
} from './ModelPlaygroundContext';

import type {
  Attachment,
  ModelPlaygroundInputContextValue,
} from './ModelPlaygroundContext';

const platform = vi.hoisted(() => ({ isModelsLoading: false }));

vi.mock('@akamai/cds-components/react', () => ({
  NotificationBanner: ({ text }: { text: string }) => (
    <div role="alert">{text}</div>
  ),
  TextArea: React.forwardRef(
    (
      props: {
        disabled?: boolean;
        onChange: (event: Event) => void;
        value: string;
      },
      _ref
    ) => (
      <textarea
        aria-label="Prompt"
        disabled={props.disabled}
        onChange={(event) => props.onChange(event.nativeEvent)}
        value={props.value}
      />
    )
  ),
  Tooltip: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

vi.mock('@akamai/cds-components/react/Tooltip', () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => (
    <span>{children}</span>
  ),
}));

vi.mock('../InferencePlatformContext', () => ({
  useInferencePlatform: () => platform,
}));

const attachment: Attachment = {
  file: new File(['image'], 'photo.png', { type: 'image/png' }),
  id: 'photo',
  name: 'photo.png',
  previewUrl: 'blob:photo',
};

type InputOverrides = Partial<ModelPlaygroundInputContextValue> & {
  attachments?: Attachment[];
  canAttachImages?: boolean;
  canUsePlayground?: boolean;
  imageError?: null | string;
  isModelDetailsLoading?: boolean;
  selectedModel?: string;
};

const renderInput = ({
  canUsePlayground = true,
  isModelDetailsLoading = false,
  selectedModel = 'image-model',
  ...overrides
}: InputOverrides = {}) => {
  const input = {
    attachments: [] as Attachment[],
    canAttachImages: true,
    imageError: null,
    inputValue: '',
    isLoading: false,
    onAttachmentAdd: vi.fn(),
    onAttachmentRemove: vi.fn(),
    onCancel: vi.fn(),
    onClearMessages: vi.fn(),
    onInputChange: vi.fn(),
    onSend: vi.fn(),
    ...overrides,
  };
  renderWithTheme(
    <ModelPlaygroundAccessContext.Provider
      value={{
        canUsePlayground,
        credentialError: '',
        isChecking: false,
        isError: false,
        retry: () => undefined,
      }}
    >
      <ModelPlaygroundModelContext.Provider
        value={{
          isModelDetailsError: false,
          isModelDetailsLoading,
          onModelChange: vi.fn(),
          selectedModel,
        }}
      >
        <ModelPlaygroundInputContext.Provider value={input}>
          <InputBox />
        </ModelPlaygroundInputContext.Provider>
      </ModelPlaygroundModelContext.Provider>
    </ModelPlaygroundAccessContext.Provider>
  );
  return input;
};

describe('InputBox', () => {
  beforeEach(() => {
    platform.isModelsLoading = false;
  });

  it('sends an image-only draft', () => {
    const { onSend } = renderInput({ attachments: [attachment] });
    fireEvent.click(screen.getByRole('button', { name: 'Send prompt' }));
    expect(onSend).toHaveBeenCalledOnce();
  });

  it('blocks a text-and-image draft while image capability is unavailable', () => {
    const { onSend } = renderInput({
      attachments: [attachment],
      canAttachImages: false,
      inputValue: 'Describe this image',
    });
    expect(screen.getByRole('button', { name: 'Send prompt' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Prompt' }), {
      key: 'Enter',
    });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('keeps image-only sending gated by playground permission', () => {
    const { onSend } = renderInput({
      attachments: [attachment],
      canUsePlayground: false,
    });
    expect(screen.getByRole('button', { name: 'Send prompt' })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Prompt' }), {
      key: 'Enter',
    });
    expect(onSend).not.toHaveBeenCalled();
  });

  it('opens the image picker and hands off files with the accepted MIME types', () => {
    const { onAttachmentAdd } = renderInput();
    const picker = screen.getByLabelText('Image files');
    const click = vi.spyOn(picker, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Attach image' }));
    expect(click).toHaveBeenCalledOnce();
    expect(picker).toHaveAttribute(
      'accept',
      'image/png,image/jpeg,image/jpg,image/webp'
    );
    const files = ['image/png', 'image/jpeg', 'image/webp'].map(
      (type) => new File(['image'], type, { type })
    );
    fireEvent.change(picker, { target: { files } });
    expect(onAttachmentAdd).toHaveBeenCalledExactlyOnceWith(files);
  });

  it('hands dropped files to attachment validation', () => {
    const { onAttachmentAdd } = renderInput();
    const files = [
      attachment.file,
      new File(['text'], 'notes.txt', { type: 'text/plain' }),
    ];
    fireEvent.drop(screen.getByRole('textbox', { name: 'Prompt' }), {
      dataTransfer: { files },
    });
    expect(onAttachmentAdd).toHaveBeenCalledExactlyOnceWith(files);
  });

  it.each([
    { items: [{ kind: 'file', type: 'image/png' }], expected: 'copy' },
    { items: [{ kind: 'file', type: 'text/plain' }], expected: 'none' },
    { items: [{ kind: 'file', type: 'video/mp4' }], expected: 'none' },
    { items: [{ kind: 'string', type: 'text/uri-list' }], expected: 'copy' },
    { items: [{ kind: 'file', type: '' }], expected: 'copy' },
    {
      items: [
        { kind: 'file', type: 'image/webp' },
        { kind: 'file', type: 'text/plain' },
      ],
      expected: 'copy',
    },
  ])('sets the drop cursor to $expected for $items', ({ items, expected }) => {
    renderInput();
    const dataTransfer = { items, dropEffect: 'move' };
    const prompt = screen.getByRole('textbox', { name: 'Prompt' });
    expect(fireEvent.dragEnter(prompt, { dataTransfer })).toBe(false);
    expect(fireEvent.dragOver(prompt, { dataTransfer })).toBe(false);
    expect(fireEvent.drop(prompt, { dataTransfer: { files: [] } })).toBe(false);
    expect(dataTransfer.dropEffect).toBe(expected);
  });

  it('rejects image dragging when image input is unavailable', () => {
    renderInput({ canAttachImages: false });
    const dataTransfer = {
      items: [{ kind: 'file', type: 'image/png' }],
      dropEffect: 'copy',
    };
    fireEvent.dragOver(screen.getByRole('textbox', { name: 'Prompt' }), {
      dataTransfer,
    });
    expect(dataTransfer.dropEffect).toBe('none');
  });

  it('accepts an image exposed only on drop without attaching URL-only data', () => {
    const { onAttachmentAdd } = renderInput();
    const prompt = screen.getByRole('textbox', { name: 'Prompt' });
    const dataTransfer = {
      items: [{ kind: 'string', type: 'text/html' }],
      dropEffect: 'move',
    };
    fireEvent.dragOver(prompt, { dataTransfer });
    expect(dataTransfer.dropEffect).toBe('copy');
    expect(fireEvent.drop(prompt, { dataTransfer: { files: [] } })).toBe(false);
    expect(onAttachmentAdd).not.toHaveBeenCalled();
    fireEvent.drop(prompt, { dataTransfer: { files: [attachment.file] } });
    expect(onAttachmentAdd).toHaveBeenCalledExactlyOnceWith([attachment.file]);
  });

  it('hands pasted images to validation without consuming pasted text or null files', () => {
    const { onAttachmentAdd } = renderInput();
    const clipboardData = {
      items: [
        { kind: 'string', type: 'text/plain' },
        { kind: 'file', type: 'image/png', getAsFile: () => attachment.file },
        { kind: 'file', type: 'image/webp', getAsFile: () => null },
        {
          kind: 'file',
          type: 'text/plain',
          getAsFile: () => new File(['text'], 'notes.txt'),
        },
      ],
    };
    expect(
      fireEvent.paste(screen.getByRole('textbox', { name: 'Prompt' }), {
        clipboardData,
      })
    ).toBe(true);
    expect(onAttachmentAdd).toHaveBeenCalledExactlyOnceWith([attachment.file]);
  });

  it('renders removable draft images and validation errors', () => {
    const { onAttachmentRemove } = renderInput({
      attachments: [attachment],
      imageError: 'Use PNG, JPEG, or WEBP.',
    });
    expect(screen.getByRole('img', { name: 'photo.png' })).toHaveAttribute(
      'src',
      'blob:photo'
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Use PNG, JPEG, or WEBP.'
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove photo.png' }));
    expect(onAttachmentRemove).toHaveBeenCalledExactlyOnceWith('photo');
  });

  it.each([
    { canAttachImages: false },
    { canUsePlayground: false },
    { isLoading: true },
    { isModelDetailsLoading: true },
    { selectedModel: '' },
  ])('blocks attachment input when gated by %j', (overrides) => {
    const { onAttachmentAdd } = renderInput({
      attachments: [attachment],
      ...overrides,
    });
    const prompt = screen.getByRole('textbox', { name: 'Prompt' });
    fireEvent.drop(prompt, { dataTransfer: { files: [attachment.file] } });
    fireEvent.paste(prompt, {
      clipboardData: {
        items: [
          { kind: 'file', type: 'image/png', getAsFile: () => attachment.file },
        ],
      },
    });
    const picker = screen.queryByLabelText('Image files');
    if (picker) {
      expect(picker).toBeDisabled();
      fireEvent.change(picker, { target: { files: [attachment.file] } });
      expect(
        screen.getByRole('button', { name: 'Attach image' })
      ).toBeDisabled();
    } else {
      expect(
        screen.queryByRole('button', { name: 'Attach image' })
      ).not.toBeInTheDocument();
    }
    expect(onAttachmentAdd).not.toHaveBeenCalled();
  });

  it('allows removing a pending image while model capability is unavailable', () => {
    const { onAttachmentRemove } = renderInput({
      attachments: [attachment],
      canAttachImages: false,
    });
    const remove = screen.getByRole('button', { name: 'Remove photo.png' });
    expect(remove).toBeEnabled();
    fireEvent.click(remove);
    expect(onAttachmentRemove).toHaveBeenCalledExactlyOnceWith('photo');
  });

  it.each([{ canUsePlayground: false }, { isLoading: true }])(
    'blocks attachment removal when gated by %j',
    (overrides) => {
      const { onAttachmentRemove } = renderInput({
        attachments: [attachment],
        ...overrides,
      });
      const remove = screen.getByRole('button', { name: 'Remove photo.png' });
      expect(remove).toBeDisabled();
      fireEvent.click(remove);
      expect(onAttachmentRemove).not.toHaveBeenCalled();
    }
  );

  it('keeps attachment input disabled while the model list loads', () => {
    platform.isModelsLoading = true;
    const { onAttachmentAdd } = renderInput();
    expect(screen.getByRole('button', { name: 'Attach image' })).toBeDisabled();
    fireEvent.drop(screen.getByRole('textbox', { name: 'Prompt' }), {
      dataTransfer: { files: [attachment.file] },
    });
    expect(onAttachmentAdd).not.toHaveBeenCalled();
  });

  it('sends image-only prompts with Enter but leaves Shift+Enter alone', () => {
    const { onSend } = renderInput({ attachments: [attachment] });
    const prompt = screen.getByRole('textbox', { name: 'Prompt' });
    fireEvent.keyDown(prompt, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(prompt, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledOnce();
  });

  it('leaves Enter on Remove alone instead of submitting the draft', () => {
    const { onSend } = renderInput({ attachments: [attachment] });
    const button = screen.getByRole('button', { name: 'Remove photo.png' });
    button.focus();
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('keeps text-only sending and input changes available', () => {
    const { onInputChange, onSend } = renderInput({
      canAttachImages: false,
      inputValue: 'Hello',
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Prompt' }), {
      target: { value: 'New prompt' },
    });
    expect(onInputChange).toHaveBeenCalledWith('New prompt');
    fireEvent.click(screen.getByRole('button', { name: 'Send prompt' }));
    expect(onSend).toHaveBeenCalledOnce();
  });

  it('cancels generation while attachment controls are disabled', () => {
    const { onCancel } = renderInput({ isLoading: true });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel generation' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
