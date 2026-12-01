import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import {
  CloudPulseActionMenu,
  CloudPulseActionMenuItem,
} from './CloudPulseActionMenu';
import { CloudPulseDashboardPDFMenuItem } from './CloudPulseDashboardPDFMenuItem';

describe('CloudPulseActionMenu', () => {
  it('opens, selects an action, and closes', async () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <CloudPulseActionMenu
        dataPendoId="widget-actions-pendo"
        dataQaId="widget-actions-qa"
      >
        <CloudPulseActionMenuItem
          icon={<span />}
          label="Maximize"
          onSelect={onSelect}
          testId="maximize"
        />
      </CloudPulseActionMenu>
    );

    const menu = screen.getByLabelText('Actions');
    await userEvent.click(menu);
    await waitFor(() => expect(menu).toHaveAttribute('open'));
    await userEvent.click(screen.getByTestId('maximize'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(menu).not.toHaveAttribute('open'));
  });

  it('disables the PDF action while downloading', async () => {
    const onDownload = vi.fn();
    renderWithTheme(
      <CloudPulseActionMenu
        dataPendoId="dashboard-actions-pendo"
        dataQaId="dashboard-actions-qa"
      >
        <CloudPulseDashboardPDFMenuItem
          disabled={false}
          isDownloading
          onDownload={onDownload}
        />
      </CloudPulseActionMenu>
    );

    const item = screen.getByTestId('global-download-pdf');
    await waitFor(() => expect(item).toHaveAttribute('disabled'));
    fireEvent.click(item);
    expect(onDownload).not.toHaveBeenCalled();
    expect(screen.getByTestId('Downloading PDF')).toBeInTheDocument();
  });

  it('invokes PDF download when enabled', () => {
    const onDownload = vi.fn();
    renderWithTheme(
      <CloudPulseActionMenu
        dataPendoId="dashboard-actions-pendo"
        dataQaId="dashboard-actions-qa"
      >
        <CloudPulseDashboardPDFMenuItem
          disabled={false}
          isDownloading={false}
          onDownload={onDownload}
        />
      </CloudPulseActionMenu>
    );
    fireEvent(
      screen.getByTestId('global-download-pdf'),
      new CustomEvent('selected')
    );
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('exposes QA and Pendo identifiers on the menu trigger', () => {
    renderWithTheme(
      <CloudPulseActionMenu
        dataPendoId="cloudpulse-widget-actions-menu-CPU Usage"
        dataQaId="cloudpulse-widget-actions-menu"
      >
        <CloudPulseActionMenuItem
          icon={<span />}
          label="Maximize"
          onSelect={vi.fn()}
        />
      </CloudPulseActionMenu>
    );

    const menu = screen.getByLabelText('Actions');
    expect(menu).toHaveAttribute(
      'data-qa-id',
      'cloudpulse-widget-actions-menu'
    );
    expect(menu).toHaveAttribute(
      'data-pendo-id',
      'cloudpulse-widget-actions-menu-CPU Usage'
    );
  });
});
