import { Tooltip } from '@akamai/cds-components/react';
import { Close, Image } from '@akamai/cds-icons/react';
import { useTheme } from '@linode/ui';
import React from 'react';

import styles from './AttachmentPreview.module.css';

import type { Attachment } from './ModelPlaygroundContext';

interface AttachmentPreviewProps {
  attachments: Attachment[];
  disabled?: boolean;
  onRemove?: (id: string) => void;
}

const formatImageSize = (bytes: number) => {
  const divisor = bytes >= 1_000_000 ? 1_000_000 : bytes >= 1_000 ? 1_000 : 1;
  const unit = divisor === 1_000_000 ? 'MB' : divisor === 1_000 ? 'KB' : 'B';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(bytes / divisor)} ${unit}`;
};

export const AttachmentPreview = ({
  attachments,
  disabled = false,
  onRemove,
}: AttachmentPreviewProps) => {
  const theme = useTheme();
  if (attachments.length === 0) return null;

  return (
    <div className={`${styles.previewRow} ${onRemove ? styles.draftRow : ''}`}>
      {attachments.map((attachment) => (
        <div className={styles.item} key={attachment.id}>
          <img
            alt={attachment.name}
            className={styles.thumbnail}
            src={attachment.previewUrl}
          />
          <div className={styles.details}>
            <Tooltip tooltipText={attachment.name}>
              <div className={styles.fileName}>{attachment.name}</div>
            </Tooltip>
            <div className={styles.format}>
              <Image
                aria-hidden="true"
                className={styles.imageIcon}
                height={16}
                width={16}
              />
              <span>
                {attachment.file.type === 'image/jpeg' ||
                attachment.file.type === 'image/jpg'
                  ? 'JPG'
                  : attachment.file.type.split('/')[1]?.toUpperCase()}
              </span>
            </div>
            <div className={styles.fileSize}>
              {formatImageSize(attachment.file.size)}
            </div>
          </div>
          {onRemove && (
            <button
              aria-label={`Remove ${attachment.name}`}
              className={styles.removeButton}
              data-theme={theme.palette.mode}
              disabled={disabled}
              onClick={() => {
                if (!disabled) onRemove(attachment.id);
              }}
              type="button"
            >
              <Close aria-hidden="true" height={12} width={12} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
};
