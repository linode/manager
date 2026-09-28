import userEvent from '@testing-library/user-event';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { VerticalLinearStepper } from './VerticalLinearStepper';

const steps = [
  {
    content: <div>Step 1 Content</div>,
    handler: vi.fn(), // Mock function for testing
    label: 'Details',
  },
  {
    content: <div>Step 2 Content</div>,
    handler: vi.fn(),
    label: 'Summary',
  },
  {
    content: <div>Step 3 Content</div>,
    handler: vi.fn(),
    label: 'Next',
  },
];

describe('VerticalLinearStepper', () => {
  it('Should render initial step content', () => {
    const { getByText, queryByText } = renderWithTheme(
      <VerticalLinearStepper steps={steps} />
    );
    expect(getByText('Step 1 Content')).toBeVisible();
    expect(getByText('Next: Summary')).toBeVisible();

    expect(queryByText('Step 2 Content')).not.toBeInTheDocument();
    expect(queryByText('Step 3 Content')).not.toBeInTheDocument();
    expect(queryByText('Previous: Details')).not.toBeInTheDocument();
  });

  it('Should navigate to second step conent', async () => {
    const { getByText, getByTestId, queryByText } = renderWithTheme(
      <VerticalLinearStepper steps={steps} />
    );
    await userEvent.click(getByTestId('summary'));

    // 1st step handler should have been called to go the 2nd step
    expect(steps[0].handler).toHaveBeenCalledTimes(1);

    expect(getByText('Previous: Details')).toBeVisible();
    expect(getByText('Step 2 Content')).toBeVisible();
    expect(getByText('Next: Next')).toBeVisible();

    expect(queryByText('Previous: Summary')).not.toBeInTheDocument();
    expect(queryByText('Step 1 Content')).not.toBeInTheDocument();
    expect(queryByText('Step 3 Content')).not.toBeInTheDocument();
  });

  it('Should navigate to final step conent', async () => {
    const { getByText, getByTestId, queryByText } = renderWithTheme(
      <VerticalLinearStepper steps={steps} />
    );
    await userEvent.click(getByTestId('summary'));
    await userEvent.click(getByTestId('next'));

    // 2nd step handler should have been called to go to the final step
    expect(steps[1].handler).toHaveBeenCalledTimes(1);

    expect(getByText('Previous: Summary')).toBeVisible();
    expect(getByText('Step 3 Content')).toBeVisible();

    expect(queryByText('Next: Summary')).not.toBeInTheDocument();
    expect(queryByText('Step 1 Content')).not.toBeInTheDocument();
    expect(queryByText('Step 2 Content')).not.toBeInTheDocument();
  });

  it('Should be able to go previous step', async () => {
    const { getByText, getByTestId, queryByText } = renderWithTheme(
      <VerticalLinearStepper steps={steps} />
    );
    await userEvent.click(getByTestId('summary'));
    await userEvent.click(getByText('Previous: Details'));

    expect(getByText('Step 1 Content')).toBeVisible();
    expect(getByText('Next: Summary')).toBeVisible();

    expect(queryByText('Step 2 Content')).not.toBeInTheDocument();
    expect(queryByText('Step 3 Content')).not.toBeInTheDocument();
  });
});
