import { Download } from '@akamai/cds-icons/react';
import { CircleProgress } from '@linode/ui';
import React from 'react';

import { CloudPulseActionMenuItem } from './CloudPulseActionMenu';

interface CloudPulseDashboardPDFMenuItemProps {
  /**
   * Whether the download action is disabled
   */
  disabled: boolean;
  /**
   * Whether a PDF download is currently in progress
   */
  isDownloading: boolean;
  /**
   * Callback invoked when the PDF download is requested
   */
  onDownload: () => void;
}

export const CloudPulseDashboardPDFMenuItem = ({
  disabled,
  isDownloading,
  onDownload,
}: CloudPulseDashboardPDFMenuItemProps) => (
  <CloudPulseActionMenuItem
    disabled={disabled || isDownloading}
    disabledReason={
      isDownloading ? 'Downloading PDF' : 'Dashboard data is not ready'
    }
    icon={
      isDownloading ? (
        <CircleProgress noPadding size="xs" />
      ) : (
        <Download height={16} width={16} />
      )
    }
    label="Download PDF"
    onSelect={onDownload}
    testId="global-download-pdf"
  />
);
