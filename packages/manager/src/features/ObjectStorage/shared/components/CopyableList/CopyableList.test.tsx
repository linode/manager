import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { CopyableList } from './CopyableList';

describe('CopyableList', () => {
  it('renders a copyable field for a value', async () => {
    const value = 'US, Fake Region, NC: us-central-1.linodeobjects.com';

    renderWithTheme(<CopyableList values={[value]} />);

    expect(screen.getByDisplayValue(value)).toBeInTheDocument();
    const copyButton = await screen.findByLabelText(
      `Copy ${value} to clipboard`
    );
    expect(copyButton).toBeInTheDocument();
  });

  it('renders a copyable field for each value in order', async () => {
    const values = [
      'US, Newark, NJ: us-east-1.linodeobjects.com',
      'US, Atlanta, GA: us-southeast-1.linodeobjects.com',
    ];

    renderWithTheme(<CopyableList values={values} />);

    const fields = screen.getAllByRole('textbox');
    expect(fields).toHaveLength(values.length);

    for (const [index, value] of values.entries()) {
      expect(fields[index]).toHaveValue(value);
      expect(
        await screen.findByLabelText(`Copy ${value} to clipboard`)
      ).toBeInTheDocument();
    }
  });

  it('renders an empty list when there are no values', () => {
    renderWithTheme(<CopyableList values={[]} />);

    expect(screen.getByRole('list')).toBeEmptyDOMElement();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
