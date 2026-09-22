import userEvent from '@testing-library/user-event';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { ModelNameCell } from './ModelNameCell';

describe('ModelNameCell Component', () => {
  it('renders a dash when no models are provided', () => {
    const { getByText } = renderWithTheme(<ModelNameCell models={[]} />);
    expect(getByText('-')).toBeInTheDocument();
  });

  it('renders a single model name when one model is provided', () => {
    const { getByText } = renderWithTheme(
      <ModelNameCell models={['Gemma 4 26B A4B IT']} />
    );
    expect(getByText('Gemma 4 26B A4B IT')).toBeInTheDocument();
  });

  it('renders the first model and a tooltip when multiple models are provided', async () => {
    const { findByRole, getByText } = renderWithTheme(
      <ModelNameCell
        models={['Gemma 4 26B A4B IT', 'Qwen3 4B Instruct', 'Qwen3 8B']}
      />
    );

    expect(getByText('Gemma 4 26B A4B IT')).toBeInTheDocument();
    expect(getByText('+2')).toBeInTheDocument();

    // Simulate hover to show tooltip
    await userEvent.hover(getByText('+2'));
    const tooltip = await findByRole('tooltip');
    expect(tooltip.textContent).toMatch(/Qwen3 4B Instruct[\s\S]*Qwen3 8B/);
  });

  it('does not render a tooltip when only one model is provided', async () => {
    const { getByText, queryByText } = renderWithTheme(
      <ModelNameCell models={['Qwen3 8B']} />
    );

    expect(getByText('Qwen3 8B')).toBeInTheDocument();
    expect(queryByText('+1')).not.toBeInTheDocument();
  });
});
