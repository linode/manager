import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { EnhancedNumberInput } from 'src/components/EnhancedNumberInput/EnhancedNumberInput';
import { wrapWithTheme } from 'src/utilities/testHelpers';

const setValue = vi.fn();

const props = {
  setValue,
  value: 1,
};

const disabledProps = {
  ...props,
  disabled: true,
};

describe('EnhancedNumberInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should increment the input's value by 1 when the plus button is clicked", async () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} />)
    );

    const addButton = getByTestId('increment-button');

    await userEvent.click(addButton);
    expect(setValue).toHaveBeenCalledWith(2);
  });

  it("should decrement the input's value by 1 when the minus button is clicked", async () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} />)
    );

    const subtractButton = getByTestId('decrement-button');

    await userEvent.click(subtractButton);
    expect(setValue).toHaveBeenCalledWith(0);
  });

  it('should update the input if the user manually adds numeric text', async () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} />)
    );

    const input = getByTestId('textfield-input');
    await userEvent.type(input, '100');
    expect(setValue).toHaveBeenCalledWith(100);
  });

  it('should prevent invalid text entry and not call setValue', async () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} />)
    );

    const input = getByTestId('textfield-input');
    await userEvent.type(input, 'prestidigitation');

    // Letters are invalid for type="number", so no onChange fires
    expect(setValue).not.toHaveBeenCalled();
  });

  const inputToPrevent = ['+', '.', 'e', 'E'];

  it.each(inputToPrevent)(
    'prevents the use of special characters like "%s", setting the value to the min',
    async (inputValue) => {
      const { getByTestId } = render(
        wrapWithTheme(<EnhancedNumberInput {...props} />)
      );

      const input = getByTestId('textfield-input');
      await userEvent.type(input, inputValue);

      // Prevented by onKeyDown, so setValue is never called
      expect(setValue).not.toHaveBeenCalled();
    }
  );

  it('prevents repeated minus signs while accepting valid digits', async () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} />)
    );

    const input = getByTestId('textfield-input');
    await userEvent.type(input, '--3');

    // '--' is blocked by onKeyDown; '3' appends to existing value '1' to make 13
    expect(setValue).toHaveBeenCalledWith(13);
  });

  it('should respect min values', () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} min={1} value={0} />)
    );

    const input = getByTestId('textfield-input') as HTMLInputElement;
    expect(input.value).toBe('1');
    expect(getByTestId('decrement-button')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('should respect max values', () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...props} max={5} value={6} />)
    );

    const input = getByTestId('textfield-input') as HTMLInputElement;
    expect(input.value).toBe('5');
    expect(getByTestId('increment-button')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });

  it('should display buttons and input as disabled when given the corresponding prop', () => {
    const { getByTestId } = render(
      wrapWithTheme(<EnhancedNumberInput {...disabledProps} />)
    );
    expect(getByTestId('textfield-input')).toHaveAttribute('disabled');
    expect(getByTestId('decrement-button')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(getByTestId('increment-button')).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
