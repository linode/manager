import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import { dashboardFactory } from 'src/factories';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { CloudPulseActionMenu } from '../shared/CloudPulseActionMenu';
import { GlobalFilterGroupByRenderer } from './GlobalFilterGroupByRenderer';

import type { GroupByOption } from './CloudPulseGroupByDrawer';

const handleChange = vi.fn();
const dashboard = dashboardFactory.build();

const mocks = vi.hoisted(() => ({
  useGlobalDimensions: vi.fn(),
}));

const mockGroupByOptions: GroupByOption[] = [
  { value: 'option1', label: 'Option 1' },
  { value: 'option2', label: 'Option 2' },
  { value: 'option3', label: 'Option 3' },
];

vi.mock('./utils', async () => {
  const actual = await vi.importActual('./utils');

  return {
    ...actual,
    useGlobalDimensions: mocks.useGlobalDimensions,
  };
});

describe('Global Group By Renderer Component', () => {
  it('opens the global group-by drawer from a menu item', async () => {
    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: false,
      options: mockGroupByOptions,
      defaultValue: [],
    });
    renderWithTheme(
      <CloudPulseActionMenu
        dataPendoId="dashboard-actions-pendo"
        dataQaId="dashboard-actions-qa"
      >
        <GlobalFilterGroupByRenderer
          handleChange={handleChange}
          inMenu
          selectedDashboard={dashboard}
        />
      </CloudPulseActionMenu>
    );

    const menu = screen.getByLabelText('Actions');
    await userEvent.click(menu);
    await waitFor(() => expect(menu).toHaveAttribute('open'));
    await userEvent.click(screen.getByTestId('group-by'));
    await waitFor(() => expect(menu).not.toHaveAttribute('open'));
    expect(await screen.findByTestId('drawer')).toBeInTheDocument();
  });
  it('should render group by icon in disabled mode on undefined dashboard', () => {
    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: true,
      options: [],
      defaultValue: [],
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={undefined}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');
    expect(groupByIcon).toBeDisabled();
  });

  it('should render group by icon in disabled mode on data loading', () => {
    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: true,
      options: [],
      defaultValue: [],
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={dashboard}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');
    expect(groupByIcon).toBeDisabled();
  });

  it('Should render group by icon as enabled and open drawer on click', async () => {
    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: false,
      options: mockGroupByOptions,
      defaultValue: [],
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={dashboard}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');
    expect(groupByIcon).toBeEnabled();

    await groupByIcon.click();

    const drawer = screen.getByTestId('drawer');
    expect(drawer).toBeInTheDocument();

    expect(handleChange).toHaveBeenCalledWith([], false);
  });

  it('Should not open drawer but group by icon should be enabled', async () => {
    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: false,
      options: mockGroupByOptions,
      defaultValue: [],
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={dashboard}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');
    expect(groupByIcon).toBeEnabled();

    const drawer = screen.queryByTestId('drawer');
    expect(drawer).not.toBeInTheDocument();
  });

  it('Should open drawer on group by icon click and have default selected values', async () => {
    const defaultValue = [mockGroupByOptions[0]];

    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: false,
      options: mockGroupByOptions,
      defaultValue,
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={dashboard}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');

    await groupByIcon.click();

    const drawer = screen.getByTestId('drawer');
    expect(drawer).toBeInTheDocument();

    expect(handleChange).toHaveBeenCalledWith([defaultValue[0].value], false);

    defaultValue.forEach((value) => {
      const option = screen.getByRole('button', { name: value.label });
      expect(option).toBeInTheDocument();
    });
  });
  it('Should disable the group by icon and show alternate tooltip text when options are empty', async () => {
    const defaultValue = [mockGroupByOptions[0]];

    mocks.useGlobalDimensions.mockReturnValue({
      isLoading: false,
      options: [],
      defaultValue,
    });
    renderWithTheme(
      <GlobalFilterGroupByRenderer
        handleChange={handleChange}
        selectedDashboard={dashboard}
      />
    );

    const groupByIcon = screen.getByTestId('group-by');
    expect(groupByIcon).toBeDisabled();

    expect(
      screen.getByTestId('No dimensions available for grouping')
    ).toBeVisible();
  });
});
