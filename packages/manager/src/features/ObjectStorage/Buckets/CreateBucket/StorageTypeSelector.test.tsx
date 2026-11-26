import { fireEvent, render, within } from '@testing-library/react';
import React from 'react';

import { StorageTypeSelector } from './StorageTypeSelector';

describe('StorageTypeSelector', () => {
  it('renders its label above the storage type options', () => {
    const { getByText } = render(
      <StorageTypeSelector onChange={vi.fn()} value="E" />
    );

    expect(getByText('Select Storage Type')).toBeVisible();
    expect(getByText('Standard')).toBeVisible();
    expect(getByText('Infrequent Access')).toBeVisible();
  });

  it('continues to report changes to the selected storage type', () => {
    const onChange = vi.fn();
    const { getByText } = render(
      <StorageTypeSelector onChange={onChange} value="E" />
    );

    fireEvent.click(getByText('Infrequent Access'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('IA');
  });

  it('renders the use cases for each storage type', () => {
    const { getAllByRole } = render(
      <StorageTypeSelector onChange={vi.fn()} value="E" />
    );

    const lists = getAllByRole('list');

    expect(lists).toHaveLength(2);
    expect(
      within(lists[0])
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual([
      'AI artifacts',
      'Media Transcoding',
      'Software & VOD content delivery',
      'Analytics and log data',
    ]);
    expect(
      within(lists[1])
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual([
      'Backups',
      'Secondary copies of data for DR',
      'Delivery origins with high offload',
    ]);
  });
});
