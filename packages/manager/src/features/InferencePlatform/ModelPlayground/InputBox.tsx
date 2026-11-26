import {
  NotificationBanner,
  TextArea,
  Tooltip,
} from '@akamai/cds-components/react';
import { Add } from '@akamai/cds-icons/react';
import { TextArea as TextAreaTokens } from '@akamai/cds-tokens';
import { TextArea as TextAreaTokensDark } from '@akamai/cds-tokens/themes/dark';
import { useTheme } from '@linode/ui';
import React, { useContext, useEffect, useRef, useState } from 'react';

import { Box } from '../components';
import { useInferencePlatform } from '../InferencePlatformContext';
import { AttachmentPreview } from './AttachmentPreview';
import { ACCEPTED_IMAGE_TYPES } from './attachmentUtils';
import styles from './InputBox.module.css';
import {
  ModelPlaygroundAccessContext,
  ModelPlaygroundInputContext,
  ModelPlaygroundModelContext,
  ModelPlaygroundOutputContext,
} from './ModelPlaygroundContext';
import { PromptActionButton } from './PromptActionButton';

const MAX_TEXTAREA_HEIGHT_PX = 240;

const resizeTextarea = (textarea: HTMLTextAreaElement) => {
  textarea.style.height = 'auto';
  const nextHeight = Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT_PX);
  textarea.style.height = `${nextHeight}px`;
  textarea.style.overflowY =
    textarea.scrollHeight > MAX_TEXTAREA_HEIGHT_PX ? 'auto' : 'hidden';
};

export const InputBox = () => {
  const { canUsePlayground } = useContext(ModelPlaygroundAccessContext);
  const {
    attachments = [],
    canAttachImages = false,
    imageError,
    imageErrorId,
    onImageErrorDismiss,
    inputValue,
    isLoading,
    onAttachmentAdd,
    onAttachmentRemove,
    onCancel,
    onInputChange,
    onSend,
  } = useContext(ModelPlaygroundInputContext);
  const { isModelDetailsLoading, selectedModel } = useContext(
    ModelPlaygroundModelContext
  );
  const { messages } = useContext(ModelPlaygroundOutputContext);
  const { isModelsLoading } = useInferencePlatform();
  const theme = useTheme();
  const inputRef = useRef<React.ComponentRef<typeof TextArea>>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const isDisabled =
    !canUsePlayground ||
    isLoading ||
    isModelsLoading ||
    isModelDetailsLoading ||
    !selectedModel;
  const hasInput = Boolean(inputValue.trim());
  const canSend =
    (hasInput || attachments.length > 0) &&
    (attachments.length === 0 || canAttachImages) &&
    !isDisabled;

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.updateComplete.then(() => {
      const root = el.shadowRoot;
      if (!root) return;

      const handle = root.querySelector<HTMLElement>('.cds-text-area--resize');
      if (handle) handle.style.display = 'none';

      const clearBtn = root.querySelector<HTMLElement>('.cds-text-area--clear');
      if (clearBtn) clearBtn.style.display = 'none';

      const textarea = root.querySelector<HTMLTextAreaElement>('textarea');
      if (textarea) {
        textarea.style.resize = 'none';
        textarea.style.maxHeight = `${MAX_TEXTAREA_HEIGHT_PX}px`;
        textarea.style.overflowX = 'hidden';
        textarea.style.paddingRight = '12px';
        resizeTextarea(textarea);
      }
    });
  }, []);

  // Auto-grow: after Lit renders the new value, measure scrollHeight and apply it
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    el.updateComplete.then(() => {
      const textarea =
        el.shadowRoot?.querySelector<HTMLTextAreaElement>('textarea');
      if (!textarea) return;

      resizeTextarea(textarea);
    });
  }, [inputValue]);

  useEffect(() => {
    if (messages.length === 0) {
      inputRef.current?.focus();
    }
  }, [messages.length]);

  useEffect(() => {
    if (!isModelsLoading && selectedModel) {
      inputRef.current?.focus();
    }
  }, [isModelsLoading, selectedModel]);

  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus();
    }
  }, [isLoading]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const fromPrompt = e.nativeEvent
      .composedPath()
      .some((element) => element instanceof HTMLTextAreaElement);
    if (fromPrompt && e.key === 'Enter' && !e.shiftKey && canSend) {
      e.preventDefault();
      onSend();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    const fileItems = Array.from(e.dataTransfer.items).filter(
      (item) => item.kind === 'file'
    );
    const hasSupportedImage = fileItems.some((item) =>
      ACCEPTED_IMAGE_TYPES.includes(item.type)
    );
    const acceptsDrop =
      !isDisabled &&
      canAttachImages &&
      (hasSupportedImage ||
        fileItems.length === 0 ||
        fileItems.some((item) => !item.type));
    e.dataTransfer.dropEffect = acceptsDrop ? 'copy' : 'none';
    setIsDragging(acceptsDrop && hasSupportedImage);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (isDisabled || !canAttachImages) return;
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onAttachmentAdd(files);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    if (isDisabled || !canAttachImages) return;
    const imageFiles = Array.from(e.clipboardData.items)
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (imageFiles.length > 0) onAttachmentAdd(imageFiles);
  };

  return (
    <Box
      onDragEnter={(e) => {
        dragDepthRef.current += 1;
        handleDragOver(e);
      }}
      onDragLeave={() => {
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setIsDragging(false);
      }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      style={{
        border: `1px solid ${
          isDisabled
            ? theme.palette.mode === 'dark'
              ? TextAreaTokensDark.Disabled.Border
              : TextAreaTokens.Disabled.Border
            : theme.borderColors.divider
        }`,
        boxSizing: 'border-box',
        backgroundColor: isDisabled
          ? theme.palette.mode === 'dark'
            ? TextAreaTokensDark.Disabled.Background
            : TextAreaTokens.Disabled.Background
          : theme.bg.white,
        borderRadius: '4px',
        cursor: isDisabled ? 'not-allowed' : undefined,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        width: '100%',
      }}
    >
      {isDragging && (
        <Box
          aria-hidden="true"
          style={{
            border: `2px dashed ${
              theme.palette.mode === 'dark' ? '#c5c5ce' : '#51515a'
            }`,
            borderRadius: '3px',
            inset: 0,
            pointerEvents: 'none',
            position: 'absolute',
            zIndex: 1,
          }}
        />
      )}
      {imageError && (
        <NotificationBanner
          dismissedAfter={10_000}
          key={imageErrorId}
          onDismissed={() => onImageErrorDismiss?.(imageErrorId)}
          style={{ margin: '8px' }}
          text={imageError}
          type="error"
        />
      )}
      <AttachmentPreview
        attachments={attachments}
        disabled={!canUsePlayground || isLoading}
        onRemove={onAttachmentRemove}
      />
      <Box
        style={{
          alignItems: 'flex-end',
          display: 'flex',
          padding: '5px 0px',
          width: '100%',
        }}
      >
        {canAttachImages && (
          <Tooltip
            className={styles.attachmentTooltip}
            tooltipPlacement="top"
            tooltipText="Attach image"
          >
            <button
              aria-label="Attach image"
              className={styles.addButton}
              data-theme={theme.palette.mode}
              disabled={isDisabled}
              onClick={() => {
                if (!isDisabled) fileInputRef.current?.click();
              }}
              type="button"
            >
              <Add aria-hidden="true" height={20} width={20} />
            </button>
          </Tooltip>
        )}
        <TextArea
          aria-label="Prompt"
          className={styles.textarea}
          data-pendo-id={
            selectedModel
              ? `Inference-model-playground-prompt-selected-${selectedModel}`
              : undefined
          }
          disabled={isDisabled}
          onChange={(e: Event) =>
            onInputChange((e.target as HTMLElement & { value: string }).value)
          }
          placeholder="Write a prompt..."
          ref={inputRef}
          rows={1}
          value={inputValue}
        />
        <PromptActionButton
          disabled={!canSend}
          isLoading={isLoading}
          modelId={selectedModel}
          onCancel={onCancel}
          onSend={onSend}
        />
      </Box>
      {canAttachImages && (
        <input
          accept={ACCEPTED_IMAGE_TYPES.join(',')}
          aria-label="Image files"
          disabled={isDisabled}
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (!isDisabled && canAttachImages && files.length > 0) {
              onAttachmentAdd(files);
            }
            e.target.value = '';
          }}
          ref={fileInputRef}
          style={{ display: 'none' }}
          type="file"
        />
      )}
    </Box>
  );
};
