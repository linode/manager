import { databaseQueries } from '@linode/queries';
import { fireEvent } from '@testing-library/react';
import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CloudPulseSelectTypes } from '../Utils/models';
import { CloudPulseCustomSelect } from './CloudPulseCustomSelect';

import type { CloudPulseServiceTypeFiltersOptions } from '../Utils/models';

const mockOptions: CloudPulseServiceTypeFiltersOptions[] = [
  {
    id: '1',
    label: 'Test1',
  },
  {
    id: '2',
    label: 'Test2',
  },
];

const queryMocks = vi.hoisted(() => ({
  useGetCustomFiltersQuery: vi.fn().mockReturnValue({
    data: [
      {
        id: '1',
        label: 'Test1',
      },
      {
        id: '2',
        label: 'Test2',
      },
    ],
    isError: false,
    isLoading: false,
    status: 'success',
  }),
}));

vi.mock('src/queries/cloudpulse/customfilters', async () => {
  const actual = await vi.importActual('src/queries/cloudpulse/customfilters');
  return {
    ...actual,
    useGetCustomFiltersQuery: queryMocks.useGetCustomFiltersQuery,
  };
});

const testFilter = 'Select a Test Filter';
const keyboardArrowDownIcon = 'KeyboardArrowDownIcon';

describe('CloudPulseCustomSelect component tests', () => {
  it('should render a component successfully with required props static', () => {
    const screen = renderWithTheme(
      <CloudPulseCustomSelect
        dashboardId={1}
        filterKey="testfilter"
        filterType="number"
        handleSelectionChange={vi.fn()}
        label="Test"
        options={mockOptions}
        placeholder={testFilter}
        type={CloudPulseSelectTypes.static}
      />
    );
    expect(screen.queryByPlaceholderText(testFilter)).toBeNull();
    expect(screen.getByLabelText('Test')).toBeInTheDocument();
    const keyDown = screen.getByTestId(keyboardArrowDownIcon);
    fireEvent.click(keyDown);
    fireEvent.click(screen.getByText('Test1'));
    const textField = screen.getByTestId('textfield-input');
    expect(textField.getAttribute('value')).toEqual('Test1');
  });

  it('should render a component successfully with required props static with multi select', () => {
    const screen = renderWithTheme(
      <CloudPulseCustomSelect
        dashboardId={1}
        filterKey="testfilter"
        filterType="number"
        handleSelectionChange={vi.fn()}
        isMultiSelect={true}
        label="CustomTest"
        options={[...mockOptions]}
        placeholder={testFilter}
        type={CloudPulseSelectTypes.static}
      />
    );
    expect(screen.queryByPlaceholderText(testFilter)).toBeNull();
    expect(screen.getByLabelText('CustomTest')).toBeInTheDocument();
    const keyDown = screen.getByTestId(keyboardArrowDownIcon);
    fireEvent.click(keyDown);
    expect(screen.getAllByText('Test1').length).toEqual(2); // here it should be 2
    expect(screen.getAllByText('Test2').length).toEqual(1); // since we didn't select this option it should be 1
    fireEvent.click(screen.getByText('Test2'));

    expect(screen.getAllByText('Test1').length).toEqual(2); // here it should be 2
    expect(screen.getAllByText('Test2').length).toEqual(2); // since we did select this option it should be 2

    fireEvent.click(keyDown); // close the drop down

    expect(screen.getAllByText('Test1').length).toEqual(1);
    expect(screen.getAllByText('Test2').length).toEqual(1);
  });

  it('should render a component successfully with required props dynamic', () => {
    const selectionChnage = vi.fn();
    const screen = renderWithTheme(
      <CloudPulseCustomSelect
        apiV4QueryKey={databaseQueries.engines}
        dashboardId={1}
        filterKey="testfilter"
        filterType="number"
        handleSelectionChange={selectionChnage}
        label="Test"
        placeholder={testFilter}
        type={CloudPulseSelectTypes.dynamic}
      />
    );
    expect(screen.queryByPlaceholderText(testFilter)).toBeNull();
    expect(screen.getByLabelText('Test')).toBeInTheDocument();
    const keyDown = screen.getByTestId(keyboardArrowDownIcon);
    fireEvent.click(keyDown);
    fireEvent.click(screen.getByText('Test1'));
    const textField = screen.getByTestId('textfield-input');
    expect(textField.getAttribute('value')).toEqual('Test1');
    expect(selectionChnage).toHaveBeenCalledTimes(1);

    // if we click on clear icon , placeholder should appear for single select
    fireEvent.click(screen.getByTitle('Clear'));
    expect(screen.getByPlaceholderText(testFilter)).toBeDefined();
  });

  it('should render a component successfully with required props dynamic multi select', () => {
    const selectionChnage = vi.fn();
    const screen = renderWithTheme(
      <CloudPulseCustomSelect
        apiV4QueryKey={databaseQueries.engines}
        dashboardId={1}
        filterKey="testfilter"
        filterType="number"
        handleSelectionChange={selectionChnage}
        isMultiSelect={true}
        label="Test"
        placeholder={testFilter}
        type={CloudPulseSelectTypes.dynamic}
      />
    );
    expect(screen.queryByPlaceholderText(testFilter)).toBeNull();
    expect(screen.getByLabelText('Test')).toBeInTheDocument();
    const keyDown = screen.getByTestId(keyboardArrowDownIcon);
    fireEvent.click(keyDown);
    expect(screen.getAllByText('Test1').length).toEqual(2); // here it should be 2
    expect(screen.getAllByText('Test2').length).toEqual(1); // since we didn't select this option it should be 1
    fireEvent.click(screen.getByText('Test2'));

    expect(screen.getAllByText('Test1').length).toEqual(2); // here it should be 2
    expect(screen.getAllByText('Test2').length).toEqual(2); // since we did select this option it should be 2

    fireEvent.click(keyDown); // close the drop down

    expect(screen.getAllByText('Test1').length).toEqual(1);
    expect(screen.getAllByText('Test2').length).toEqual(1);
    expect(selectionChnage).toHaveBeenCalledTimes(2); // check if selection change is called twice as we selected two options

    // if we click on clear icon , placeholder should appear
    fireEvent.click(screen.getByTitle('Clear'));
    expect(screen.getByPlaceholderText(testFilter)).toBeDefined();
  });

  it('should render a component successfully with static props and no default value with isOptional true', () => {
    renderWithTheme(
      <CloudPulseCustomSelect
        dashboardId={1}
        filterKey="testfilter"
        filterType="number"
        handleSelectionChange={vi.fn()}
        isOptional={true}
        label="Test"
        options={mockOptions}
        placeholder={'Select a Value'}
        type={CloudPulseSelectTypes.static}
      />
    );
    expect(screen.queryByPlaceholderText(testFilter)).toBeNull();
    expect(screen.getByPlaceholderText('Select a Value')).toBeVisible(); // default value should not be visible in case of optional filter
    expect(screen.getByLabelText('Test (optional)')).toBeVisible();
  });

  describe('pinned All option', () => {
    const allOption: CloudPulseServiceTypeFiltersOptions = {
      id: 'all_models',
      label: 'All Models',
    };

    it('defaults to All-only, hides Select All and disables individuals', () => {
      const handleSelectionChange = vi.fn();
      const screen = renderWithTheme(
        <CloudPulseCustomSelect
          allOption={allOption}
          apiV4QueryKey={databaseQueries.engines}
          dashboardId={12}
          filterKey="model_id"
          filterType="string"
          handleSelectionChange={handleSelectionChange}
          isMultiSelect={true}
          label="Model Names"
          placeholder="Select Model Names"
          type={CloudPulseSelectTypes.dynamic}
        />
      );

      expect(handleSelectionChange).toHaveBeenCalledWith(
        'model_id',
        ['all_models'],
        ['All Models']
      );

      fireEvent.click(screen.getByTestId(keyboardArrowDownIcon));

      // Pinned All option is listed, generic Select All is hidden
      expect(screen.getByRole('option', { name: 'All Models' })).toBeVisible();
      expect(
        screen.queryByRole('option', { name: 'Select All' })
      ).not.toBeInTheDocument();
      // Individuals are disabled while All is selected
      expect(screen.getByRole('option', { name: 'Test1' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(screen.getByRole('option', { name: 'Test2' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('deselecting All enables individuals and selecting one disables All', () => {
      const screen = renderWithTheme(
        <CloudPulseCustomSelect
          allOption={allOption}
          apiV4QueryKey={databaseQueries.engines}
          dashboardId={12}
          filterKey="model_id"
          filterType="string"
          handleSelectionChange={vi.fn()}
          isMultiSelect={true}
          label="Model Names"
          placeholder="Select Model Names"
          type={CloudPulseSelectTypes.dynamic}
        />
      );

      fireEvent.click(screen.getByTestId(keyboardArrowDownIcon));

      // Deselect All Models
      fireEvent.click(screen.getByRole('option', { name: 'All Models' }));
      expect(
        screen.getByRole('option', { name: 'All Models' })
      ).toHaveAttribute('aria-selected', 'false');
      expect(screen.getByRole('option', { name: 'Test1' })).toHaveAttribute(
        'aria-disabled',
        'false'
      );

      // Select an individual model, All Models becomes disabled
      fireEvent.click(screen.getByRole('option', { name: 'Test1' }));
      expect(screen.getByRole('option', { name: 'Test1' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(
        screen.getByRole('option', { name: 'All Models' })
      ).toHaveAttribute('aria-disabled', 'true');
    });

    it('honors saved individual preferences over the All default', () => {
      const handleSelectionChange = vi.fn();
      renderWithTheme(
        <CloudPulseCustomSelect
          allOption={allOption}
          apiV4QueryKey={databaseQueries.engines}
          dashboardId={12}
          defaultValue={['2']}
          filterKey="model_id"
          filterType="string"
          handleSelectionChange={handleSelectionChange}
          isMultiSelect={true}
          label="Model Names"
          placeholder="Select Model Names"
          type={CloudPulseSelectTypes.dynamic}
        />
      );

      expect(handleSelectionChange).toHaveBeenCalledWith(
        'model_id',
        ['2'],
        ['Test2']
      );
    });
  });

  describe('maxSelections limit', () => {
    const threeOptions: CloudPulseServiceTypeFiltersOptions[] = [
      { id: '1', label: 'Test1' },
      { id: '2', label: 'Test2' },
      { id: '3', label: 'Test3' },
    ];

    it('shows helper text and disables unselected options once the limit is reached', () => {
      const screen = renderWithTheme(
        <CloudPulseCustomSelect
          dashboardId={12}
          filterKey="testfilter"
          filterType="string"
          handleSelectionChange={vi.fn()}
          isMultiSelect={true}
          isOptional={true}
          label="Model Names"
          maxSelections={1}
          options={threeOptions}
          placeholder="Select Model Names"
          type={CloudPulseSelectTypes.static}
        />
      );

      expect(
        screen.getByText('Select up to 1 Model Names')
      ).toBeInTheDocument();

      fireEvent.click(screen.getByTestId(keyboardArrowDownIcon));
      fireEvent.click(screen.getByRole('option', { name: 'Test1' }));

      expect(screen.getByRole('option', { name: 'Test1' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(screen.getByRole('option', { name: 'Test2' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(screen.getByRole('option', { name: 'Test3' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('keeps All Models exempt from the limit', () => {
      const allModels: CloudPulseServiceTypeFiltersOptions = {
        id: 'all_models',
        label: 'All Models',
      };
      const screen = renderWithTheme(
        <CloudPulseCustomSelect
          allOption={allModels}
          dashboardId={12}
          filterKey="model_id"
          filterType="string"
          handleSelectionChange={vi.fn()}
          isMultiSelect={true}
          label="Model Names"
          maxSelections={1}
          options={threeOptions}
          placeholder="Select Model Names"
          type={CloudPulseSelectTypes.static}
        />
      );

      // Defaults to All-only; individuals disabled by All logic, not the cap
      fireEvent.click(screen.getByTestId(keyboardArrowDownIcon));
      expect(
        screen.getByRole('option', { name: 'All Models' })
      ).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('option', { name: 'Test1' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });
  });
});
