import {
  getInitialDefaultSelections,
  handleCustomSelectionChange,
} from './CloudPulseCustomSelectUtils';

import type { CloudPulseServiceTypeFiltersOptions } from '../Utils/models';

it('test handleCustomSelectionChange method for single selection', () => {
  const selectedValue: CloudPulseServiceTypeFiltersOptions = {
    id: '1',
    label: 'Test',
  };
  const handleSelectionChange = vi.fn();
  const result = handleCustomSelectionChange({
    clearSelections: [],
    filterKey: 'test',
    handleSelectionChange,
    value: selectedValue,
    dashboardId: 1,
  });

  expect(result).toBeDefined();
  expect(result).toEqual(selectedValue);
  expect(handleSelectionChange).toBeCalledTimes(1);
});

it('test handleCustomSelectionChange method for multiple selection', () => {
  const selectedValue: CloudPulseServiceTypeFiltersOptions[] = [
    {
      id: '1',
      label: 'Test',
    },
  ];
  const handleSelectionChange = vi.fn();
  const result = handleCustomSelectionChange({
    clearSelections: [],
    filterKey: 'test',
    handleSelectionChange,
    value: selectedValue,
    dashboardId: 1,
  });

  expect(result).toBeDefined();
  expect(Array.isArray(result)).toBe(true);
  expect(result).toEqual(selectedValue);
  expect(handleSelectionChange).toBeCalledTimes(1);
});

it('test getInitialDefaultSelections method for single selection', () => {
  const handleSelectionChange = vi.fn();

  const options: CloudPulseServiceTypeFiltersOptions[] = [
    {
      id: '1',
      label: 'Test',
    },
  ];

  let result = getInitialDefaultSelections({
    defaultValue: '1',
    filterKey: 'test',
    handleSelectionChange,
    isMultiSelect: false,
    options,
    savePreferences: true,
  });

  expect(Array.isArray(result)).toBe(false);
  expect(result).toEqual(options[0]);
  expect(handleSelectionChange).toBeCalledTimes(1);

  result = getInitialDefaultSelections({
    filterKey: 'test',
    handleSelectionChange,
    isMultiSelect: false,
    options,
    preferences: {
      test: '2',
    },
    savePreferences: true,
  });
  expect(result).toEqual(undefined);
  expect(handleSelectionChange).toBeCalledTimes(2);
});

it('test getInitialDefaultSelections method for multi selection', () => {
  const handleSelectionChange = vi.fn();

  const options: CloudPulseServiceTypeFiltersOptions[] = [
    {
      id: '1',
      label: 'Test',
    },
  ];

  let result = getInitialDefaultSelections({
    defaultValue: ['1'],
    filterKey: 'test',
    handleSelectionChange,
    isMultiSelect: true,
    options,
    savePreferences: true,
  });

  expect(Array.isArray(result)).toBe(true);
  expect(result).toEqual(options);
  expect(handleSelectionChange).toBeCalledTimes(1);

  result = getInitialDefaultSelections({
    filterKey: 'test',
    handleSelectionChange,
    isMultiSelect: false,
    options,
    preferences: {
      test: '2',
    },
    savePreferences: true,
  });
  expect(result).toEqual(undefined);
  expect(handleSelectionChange).toBeCalledTimes(2);
});

it('defaults model names to all options without a saved preference', () => {
  const handleSelectionChange = vi.fn();
  const options: CloudPulseServiceTypeFiltersOptions[] = [
    { id: 'model-1', label: 'Model 1' },
    { id: 'model-2', label: 'Model 2' },
  ];

  const result = getInitialDefaultSelections({
    filterKey: 'model_id',
    handleSelectionChange,
    isMultiSelect: true,
    options,
    savePreferences: true,
  });

  expect(result).toEqual(options);
  expect(handleSelectionChange).toHaveBeenCalledWith(
    'model_id',
    ['model-1', 'model-2'],
    ['Model 1', 'Model 2']
  );
});

it('honors saved model-name preferences', () => {
  const handleSelectionChange = vi.fn();
  const options: CloudPulseServiceTypeFiltersOptions[] = [
    { id: 'model-1', label: 'Model 1' },
    { id: 'model-2', label: 'Model 2' },
  ];

  const result = getInitialDefaultSelections({
    defaultValue: ['model-2'],
    filterKey: 'model_id',
    handleSelectionChange,
    isMultiSelect: true,
    options,
    savePreferences: true,
  });

  expect(result).toEqual([options[1]]);
  expect(handleSelectionChange).toHaveBeenCalledWith(
    'model_id',
    ['model-2'],
    ['Model 2']
  );
});

it('honors saved model-name preferences when saving is disabled', () => {
  const handleSelectionChange = vi.fn();
  const options: CloudPulseServiceTypeFiltersOptions[] = [
    { id: 'model-1', label: 'Model 1' },
    { id: 'model-2', label: 'Model 2' },
  ];

  const result = getInitialDefaultSelections({
    defaultValue: ['model-1'],
    filterKey: 'model_id',
    handleSelectionChange,
    isMultiSelect: true,
    options,
    savePreferences: false,
  });

  expect(result).toEqual([options[0]]);
  expect(handleSelectionChange).toHaveBeenCalledWith(
    'model_id',
    ['model-1'],
    ['Model 1']
  );
});

describe('getInitialDefaultSelections with a pinned All option', () => {
  const allOption: CloudPulseServiceTypeFiltersOptions = {
    id: 'all_models',
    label: 'All Models',
  };
  const options: CloudPulseServiceTypeFiltersOptions[] = [
    allOption,
    { id: 'model-1', label: 'Model 1' },
    { id: 'model-2', label: 'Model 2' },
  ];

  it('defaults to All-only without a saved preference', () => {
    const handleSelectionChange = vi.fn();

    const result = getInitialDefaultSelections({
      allOption,
      filterKey: 'model_id',
      handleSelectionChange,
      isMultiSelect: true,
      options,
      savePreferences: true,
    });

    expect(result).toEqual([allOption]);
    expect(handleSelectionChange).toHaveBeenCalledWith(
      'model_id',
      ['all_models'],
      ['All Models']
    );
  });

  it('honors saved individual preferences', () => {
    const handleSelectionChange = vi.fn();

    const result = getInitialDefaultSelections({
      allOption,
      defaultValue: ['model-2'],
      filterKey: 'model_id',
      handleSelectionChange,
      isMultiSelect: true,
      options,
      savePreferences: true,
    });

    expect(result).toEqual([options[2]]);
    expect(handleSelectionChange).toHaveBeenCalledWith(
      'model_id',
      ['model-2'],
      ['Model 2']
    );
  });

  it('normalizes a mixed saved preference to All-only', () => {
    const handleSelectionChange = vi.fn();

    const result = getInitialDefaultSelections({
      allOption,
      defaultValue: ['all_models', 'model-1'],
      filterKey: 'model_id',
      handleSelectionChange,
      isMultiSelect: true,
      options,
      savePreferences: true,
    });

    expect(result).toEqual([allOption]);
    expect(handleSelectionChange).toHaveBeenCalledWith(
      'model_id',
      ['all_models'],
      ['All Models']
    );
  });

  it('truncates saved individual preferences to maxSelections', () => {
    const handleSelectionChange = vi.fn();

    const result = getInitialDefaultSelections({
      allOption,
      defaultValue: ['model-1', 'model-2'],
      filterKey: 'model_id',
      handleSelectionChange,
      isMultiSelect: true,
      maxSelections: 1,
      options,
      savePreferences: true,
    });

    expect(result).toEqual([{ id: 'model-1', label: 'Model 1' }]);
    expect(handleSelectionChange).toHaveBeenCalledWith(
      'model_id',
      ['model-1'],
      ['Model 1']
    );
  });
});
