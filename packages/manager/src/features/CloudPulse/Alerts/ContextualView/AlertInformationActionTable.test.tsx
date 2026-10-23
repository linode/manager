import { within } from '@testing-library/react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { alertFactory } from 'src/factories/cloudpulse/alerts';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { AlertInformationActionTable } from './AlertInformationActionTable';

import type {
  AlertInformationActionTableProps,
  TableColumnHeader,
} from './AlertInformationActionTable';

const mockUpdateAlerts = vi.fn();

const mockQuery = vi.hoisted(() => ({
  useAllEntitiesByAlertsQuery: vi.fn(),
  useLinodeQuery: vi.fn(),
}));
vi.mock('src/queries/cloudpulse/useAlertsMutation', async () => {
  const actual = await vi.importActual(
    'src/queries/cloudpulse/useAlertsMutation'
  );
  return {
    ...actual,
    useAlertsMutation: () => mockUpdateAlerts,
  };
});

vi.mock('src/queries/cloudpulse/alerts', async () => {
  const actual = await vi.importActual('src/queries/cloudpulse/alerts');
  return {
    ...actual,
    useAllEntitiesByAlertsQuery: mockQuery.useAllEntitiesByAlertsQuery,
  };
});

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useLinodeQuery: mockQuery.useLinodeQuery,
  };
});

const serviceType = 'linode';
const entityId = '123';
const entityName = 'test-instance';
const alerts = [
  ...alertFactory.buildList(7, {
    service_type: serviceType,
    status: 'enabled',
  }),
  alertFactory.build({
    id: 9,
    service_type: serviceType,
    type: 'user',
    scope: 'entity',
  }),
  alertFactory.build({
    id: 10,
    service_type: serviceType,
    type: 'user',
    scope: 'account',
  }),
  alertFactory.build({
    id: 11,
    service_type: serviceType,
    type: 'user',
    scope: 'region',
  }),
];

const columns: TableColumnHeader[] = [
  { columnName: 'Alert Name', label: 'label' },
  { columnName: 'Metric Threshold', label: 'id' },
  { columnName: 'Alert Type', label: 'type' },
  { columnName: 'Scope', label: 'scope' },
];
const props: AlertInformationActionTableProps = {
  alerts,
  columns,
  entityId,
  entityName,
  serviceType,
  orderByColumn: 'Alert Name',
};

describe('Alert Listing Reusable Table for contextual view', () => {
  beforeEach(() => {
    mockUpdateAlerts.mockClear();
    mockUpdateAlerts.mockResolvedValue({});

    mockQuery.useAllEntitiesByAlertsQuery.mockReturnValue({
      alertEntityMap: new Map([
        [1, ['123']],
        [2, ['123']],
        [3, ['123']],
        [4, ['123']],
        [5, ['123']],
        [6, ['123']],
        [7, ['123']],
        [9, []],
        [10, []],
        [11, []],
      ]),
      isError: false,
      isLoading: false,
    });

    mockQuery.useLinodeQuery.mockReturnValue({
      data: {
        id: 123,
        label: 'test-instance',
        alerts: {
          system_alerts: [1, 2, 3, 4, 5, 6, 7],
          user_alerts: [],
        },
      },
      isLoading: false,
      isError: false,
    });
  });

  it('Should render alert table', async () => {
    renderWithTheme(<AlertInformationActionTable {...props} />);

    expect(screen.getByText('Alert Name')).toBeVisible();
    expect(screen.getByText('Metric Threshold')).toBeVisible();
    expect(screen.getByText('Alert Type')).toBeVisible();
    expect(screen.getByText('Scope')).toBeVisible();
  });

  it('Should show message for empty table', () => {
    const { getByText } = renderWithTheme(
      <AlertInformationActionTable {...props} alerts={[]} />
    );

    expect(getByText('No data to display.')).toBeInTheDocument();
  });

  it('Should render table row toggle in table row', async () => {
    const { findByTestId } = renderWithTheme(
      <AlertInformationActionTable {...props} />
    );
    const alert = alerts[0];
    const row = await findByTestId(alert.id);

    const switchElement = await within(row).findByRole('switch');

    expect(switchElement).toHaveProperty('checked');
  });

  it('Should show confirm dialog on save button click when changes are made', async () => {
    renderWithTheme(
      <AlertInformationActionTable
        {...props}
        serviceType="dbaas"
        showConfirmationDialog
      />
    );

    // First toggle an alert to make changes
    const alert = alerts[0];
    const row = await screen.findByTestId(alert.id);
    const toggle = await within(row).findByRole('switch');
    await userEvent.click(toggle);

    // Now the save button should be enabled
    const saveButton = screen.getByTestId('save-alerts');
    expect(saveButton).not.toBeDisabled();

    // Click save and verify dialog appears
    await userEvent.click(saveButton);
    expect(screen.getByTestId('confirmation-dialog')).toBeVisible();
  });

  it('Should hide confirm dialog on save button click when changes are made', async () => {
    renderWithTheme(
      <AlertInformationActionTable {...props} serviceType="dbaas" />
    );

    // First toggle an alert to make changes
    const alert = alerts[0];
    const row = await screen.findByTestId(alert.id);
    const toggle = await within(row).findByRole('switch');
    await userEvent.click(toggle);

    // Now the save button should be enabled
    const saveButton = screen.getByTestId('save-alerts');
    expect(saveButton).not.toBeDisabled();

    // Click save and verify dialog appears
    await userEvent.click(saveButton);
    expect(screen.queryByTestId('confirmation-dialog')).not.toBeInTheDocument();
  });

  it('Should have save button in disabled form when no changes are made', () => {
    renderWithTheme(
      <AlertInformationActionTable {...props} serviceType="dbaas" />
    );

    const saveButton = screen.getByTestId('save-alerts');
    expect(saveButton).toBeDisabled();
    expect(saveButton).toHaveAttribute(
      'data-pendo-id',
      'contextual-alerts-save-new'
    );
  });

  it('Should send correct payload to the API when save button is clicked in edit mode', async () => {
    renderWithTheme(
      <AlertInformationActionTable
        {...props}
        alerts={alerts}
        serviceType="dbaas"
      />
    );

    // Toggle entity-level user alert with ID 2 to enable it
    const userAlertRow = await screen.findByTestId('9');
    await userEvent.click(await within(userAlertRow).findByRole('switch'));

    const saveButton = screen.getByTestId('save-alerts');
    expect(saveButton).not.toBeDisabled();
    await userEvent.click(saveButton);

    // Verify that account and region level alerts are not included in the payload
    expect(mockUpdateAlerts).toHaveBeenCalledWith({
      system_alerts: [1, 2, 3, 4, 5, 6, 7],
      user_alerts: [9],
    });
  });

  it('Should not render save button for linode service type', () => {
    // For linode, save is handled by the service owner component (e.g. LinodeAlerts unified save button).
    renderWithTheme(<AlertInformationActionTable {...props} />); // props.serviceType is 'linode'

    expect(screen.queryByTestId('save-alerts')).not.toBeInTheDocument();
  });

  it('Should call onToggleAlert with correct payload when a toggle is clicked for linode service type', async () => {
    // Even though the save button is hidden for linode, the toggle still fires onToggleAlert
    // so the service owner can collect the payload for its own save flow.
    const onToggleAlert = vi.fn();
    renderWithTheme(
      <AlertInformationActionTable {...props} onToggleAlert={onToggleAlert} />
    );

    // Toggle entity-level user alert id 9 to enable it
    const userAlertRow = await screen.findByTestId('9');
    await userEvent.click(within(userAlertRow).getByRole('switch'));

    // Raw payload passed to service owner: system_alerts unchanged, user_alerts with the newly toggled alert id 9,
    // and hasUnsavedChanges is true
    expect(onToggleAlert).toHaveBeenCalledWith(
      {
        system_alerts: [1, 2, 3, 4, 5, 6, 7],
        user_alerts: [9],
      },
      true // hasUnsavedChanges
    );
  });
});
