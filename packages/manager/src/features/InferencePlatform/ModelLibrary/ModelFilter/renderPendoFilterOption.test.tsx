import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { InputModesFilter } from './InputModesFilter';
import { OutputModesFilter } from './OutputModesFilter';
import { UseCaseFilter } from './UseCaseFilter';

const MODE_OPTIONS = ['text', 'image'];
const PENDO_ATTRIBUTE = 'data-pendo-id';

describe('multi-select filter Pendo option tags', () => {
  it.each([
    [
      'Input Modes',
      'inference-model-library-filter-by-input-modes',
      <InputModesFilter
        inputModes={MODE_OPTIONS}
        key="input"
        onFilterChange={vi.fn()}
        selectedInputModes={[]}
      />,
    ],
    [
      'Output Modes',
      'inference-model-library-filter-by-output-modes',
      <OutputModesFilter
        key="output"
        onFilterChange={vi.fn()}
        outputModes={MODE_OPTIONS}
        selectedOutputModes={[]}
      />,
    ],
    [
      'Use Case',
      'inference-model-library-filter-by-use-case',
      <UseCaseFilter
        key="use-case"
        onFilterChange={vi.fn()}
        selectedUseCaseTags={[]}
        useCaseTags={MODE_OPTIONS}
      />,
    ],
  ])(
    'namespaces each %s option and keeps Select All untouched',
    async (label, prefix, filter) => {
      const user = userEvent.setup();
      const { getByRole } = renderWithTheme(filter);

      await user.click(getByRole('combobox', { name: label }));

      expect(getByRole('option', { name: 'text' })).toHaveAttribute(
        PENDO_ATTRIBUTE,
        `${prefix}-text`
      );
      expect(getByRole('option', { name: 'image' })).toHaveAttribute(
        PENDO_ATTRIBUTE,
        `${prefix}-image`
      );
      expect(getByRole('option', { name: /^Select All/ })).toHaveAttribute(
        PENDO_ATTRIBUTE,
        expect.stringMatching(/^Select All/)
      );
    }
  );
});
