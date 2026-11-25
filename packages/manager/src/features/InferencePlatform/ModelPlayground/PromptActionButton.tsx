import { ArrowUp, Square } from '@akamai/cds-icons/react';
import React from 'react';

import styles from './PromptActionButton.module.css';

interface PromptActionButtonProps {
  disabled: boolean;
  isLoading: boolean;
  modelId: string;
  onCancel: () => void;
  onSend: () => void;
}

export const PromptActionButton = ({
  disabled,
  isLoading,
  modelId,
  onCancel,
  onSend,
}: PromptActionButtonProps) => {
  if (isLoading) {
    return (
      <button
        aria-label="Cancel generation"
        className={`${styles.actionButton} ${styles.cancelButton}`}
        data-pendo-id={`inference-model-playground-stop-response-${modelId}`}
        onClick={onCancel}
        type="button"
      >
        <Square aria-hidden="true" className={styles.cancelIcon} />
      </button>
    );
  }

  return (
    <button
      aria-label="Send prompt"
      className={`${styles.actionButton} ${styles.sendButton}`}
      data-pendo-id={`inference-model-playground-send-prompt-${modelId}`}
      disabled={disabled}
      onClick={onSend}
      type="button"
    >
      <ArrowUp aria-hidden="true" className={styles.sendIcon} />
    </button>
  );
};
