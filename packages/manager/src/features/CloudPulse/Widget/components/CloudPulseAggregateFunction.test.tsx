import { act } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { convertStringToCamelCasesWithSpaces } from '../../Utils/utils';
import { CloudPulseAggregateFunction } from './CloudPulseAggregateFunction';

import type { AggregateFunctionProperties } from './CloudPulseAggregateFunction';

const mocks = vi.hoisted(() => ({
  useFlags: vi.fn(),
}));

vi.mock('src/hooks/useFlags', () => ({
  useFlags: mocks.useFlags,
}));

interface AggregateFunctionOption {
  label: string;
  value: string;
}

type CdsSelectHost = HTMLElement & {
  disabled?: boolean;
  placeholder?: string;
  selected?: AggregateFunctionOption | null;
};

const availableAggregateFunctions = ['max', 'min', 'avg'];
const defaultAggregateFunction = 'avg';

const props: AggregateFunctionProperties = {
  availableAggregateFunctions,
  defaultAggregateFunction,
  onAggregateFuncChange: vi.fn(),
};

/**
 * CDS Select is a Lit web component that renders its combobox inside a shadow
 * root, so Testing Library role queries cannot reach it. We assert against the
 * `cds-select` host element's properties and simulate selection by dispatching
 * the `change` CustomEvent the component listens for.
 */
const getCdsSelect = (container: HTMLElement): CdsSelectHost => {
  // eslint-disable-next-line testing-library/no-node-access -- CDS web component
  const select = container.querySelector('cds-select');
  expect(select).toBeInTheDocument();
  return select as CdsSelectHost;
};

describe('Cloud Pulse Aggregate Function', () => {
  beforeEach(() => {
    mocks.useFlags.mockReturnValue({ aclp: { useCdsSelect: true } });
  });

  it('should check for the selected value in aggregate function dropdown', () => {
    const { container, getByTestId } = renderWithTheme(
      <CloudPulseAggregateFunction {...props} />
    );

    const dropdown = getCdsSelect(container);

    // In the borderless variant the selected value is surfaced via the placeholder.
    expect(dropdown.placeholder).toBe(
      convertStringToCamelCasesWithSpaces(defaultAggregateFunction)
    );
    expect(dropdown.selected?.value).toBe(defaultAggregateFunction);

    expect(getByTestId('Aggregation function')).toBeInTheDocument(); // test id for tooltip
  });

  it('should select the aggregate function on change', () => {
    const onAggregateFuncChange = vi.fn();
    const { container } = renderWithTheme(
      <CloudPulseAggregateFunction
        {...props}
        onAggregateFuncChange={onAggregateFuncChange}
      />
    );

    const dropdown = getCdsSelect(container);

    act(() => {
      dropdown.dispatchEvent(
        new CustomEvent('change', {
          bubbles: true,
          detail: { label: 'min', value: 'min' },
        })
      );
    });

    expect(onAggregateFuncChange).toHaveBeenCalledWith('min');
    expect(getCdsSelect(container).placeholder).toBe('Min');
  });

  it('should disable the dropdown if there is only one option', () => {
    const { container } = renderWithTheme(
      <CloudPulseAggregateFunction
        {...props}
        availableAggregateFunctions={['max']}
      />
    );

    const dropdown = getCdsSelect(container);

    expect(dropdown.disabled).toBe(true);
    expect(dropdown.placeholder).toBe('Max');
  });
});
