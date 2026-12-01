import { Download } from '@akamai/cds-icons/react';
import { useSnackbar } from 'notistack';
import React from 'react';
import { CSVLink } from 'react-csv';
import { createPortal } from 'react-dom';

import {
  cleanCSVData,
  DownloadCSV,
} from 'src/components/DownloadCSV/DownloadCSV';

import { CloudPulseActionMenuItem } from '../../shared/CloudPulseActionMenu';
import { generateCSVData } from './CloudPulseWidgetCSVUtils';

import type {
  CSVDataProps,
  NonTimedCSVDataProps,
} from './CloudPulseWidgetCSVUtils';

export const CloudPulseWidgetCSVDownloader = React.memo(
  (props: (CSVDataProps | NonTimedCSVDataProps) & { inMenu?: boolean }) => {
    const csvRef = React.useRef<(CSVLink & { link: HTMLAnchorElement }) | null>(
      null
    );
    const { enqueueSnackbar } = useSnackbar();
    const { data, widget, dashboardName, duration, isDataLoading } = props;
    const enableDownloadIcon =
      data &&
      data.length > 0 &&
      widget &&
      dashboardName &&
      duration &&
      !isDataLoading;
    const csvData = React.useMemo(
      () => (enableDownloadIcon ? generateCSVData(props) : []),
      [enableDownloadIcon, props]
    );

    const handleDownloadClick = React.useCallback(() => {
      csvRef.current?.link.click();
      enqueueSnackbar('Downloaded CSV.', {
        variant: 'success',
        autoHideDuration: 5000,
      });
    }, [enqueueSnackbar]);

    if (props.inMenu) {
      return (
        <CloudPulseActionMenuItem
          disabled={!enableDownloadIcon}
          disabledReason="No data available for download"
          icon={<Download height={16} width={16} />}
          label="Download CSV"
          onSelect={handleDownloadClick}
          pendoId={`Widget CSV Download - ${widget.label ?? 'widget'}`}
          testId="widget-download-csv"
        >
          {createPortal(
            <CSVLink
              aria-hidden={true}
              data={cleanCSVData(csvData)}
              filename={`${widget.label ?? 'widget'}.csv`}
              headers={[]}
              // react-csv's types incorrectly combine its component and anchor refs.
              ref={csvRef as never}
              style={{ display: 'none' }}
              tabIndex={-1}
            />,
            document.body
          )}
        </CloudPulseActionMenuItem>
      );
    }

    return (
      <DownloadCSV
        buttonType="styledLink"
        csvRef={csvRef}
        data={csvData}
        dataPendoId={`Widget CSV Download - ${widget.label ?? 'widget'}`}
        disabled={!enableDownloadIcon}
        filename={`${widget.label ?? 'widget'}.csv`}
        headers={[]}
        icon={<Download height={20} width={20} />}
        onClick={handleDownloadClick}
        sx={(theme) => ({
          alignItems: 'center',
          color: theme.tokens.alias.Content.Icon.Primary.Default, // consistent icon with other icons in the widget header
          display: 'flex',
          justifyContent: 'center',
          padding: 0,
        })}
        text=""
      />
    );
  }
);
