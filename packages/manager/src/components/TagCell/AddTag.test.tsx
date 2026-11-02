import { fireEvent, screen, waitFor } from '@testing-library/react';
import * as React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { AddTag } from './AddTag';

const queryMocks = vi.hoisted(() => ({
  updateTagsSuggestionsData: vi.fn(),
  useAllTagsQuery: vi.fn(),
  useProfile: vi.fn(),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    ...queryMocks,
  };
});

describe('AddTag', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    queryMocks.useProfile.mockReturnValue({ data: { restricted: true } });
    queryMocks.useAllTagsQuery.mockReturnValue({ data: undefined });
  });

  it('submits a typed label without an account tag list', async () => {
    const addTag = vi.fn().mockResolvedValue(undefined);
    renderWithTheme(<AddTag addTag={addTag} existingTags={[]} />);

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'tag-new' },
    });
    fireEvent.click(
      await screen.findByRole('option', { name: 'Add "tag-new"' })
    );

    await waitFor(() => expect(addTag).toHaveBeenCalledWith('tag-new'));
    expect(queryMocks.useAllTagsQuery).toHaveBeenCalledWith(false);
    expect(queryMocks.updateTagsSuggestionsData).not.toHaveBeenCalled();
  });

  it('ignores cached account tags for restricted users', async () => {
    queryMocks.useAllTagsQuery.mockReturnValue({
      data: [{ label: 'tag-new' }, { label: 'other-account-tag' }],
    });
    const addTag = vi.fn().mockResolvedValue(undefined);
    renderWithTheme(<AddTag addTag={addTag} existingTags={[]} />);

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'tag-new' },
    });
    fireEvent.click(
      await screen.findByRole('option', { name: 'Add "tag-new"' })
    );

    await waitFor(() => expect(addTag).toHaveBeenCalledWith('tag-new'));
    expect(queryMocks.updateTagsSuggestionsData).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'other-account-tag' },
    });
    expect(
      await screen.findByRole('option', { name: 'Add "other-account-tag"' })
    ).toBeVisible();
  });

  it('prevents duplicates but allows adding a tag after it is removed', async () => {
    const addTag = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderWithTheme(
      <AddTag addTag={addTag} existingTags={['tag-new']} />
    );

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'TAG-NEW' },
    });
    expect(await screen.findByText('"TAG-NEW" already added')).toBeVisible();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();

    rerender(<AddTag addTag={addTag} existingTags={[]} />);
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'TAG-NEW' },
    });
    fireEvent.click(
      await screen.findByRole('option', { name: 'Add "TAG-NEW"' })
    );

    await waitFor(() => expect(addTag).toHaveBeenCalledWith('TAG-NEW'));
  });

  it('preserves account tag suggestions for unrestricted users', async () => {
    queryMocks.useProfile.mockReturnValue({ data: { restricted: false } });
    queryMocks.useAllTagsQuery.mockReturnValue({
      data: [{ label: 'tag-new' }, { label: 'attached' }],
    });
    const addTag = vi.fn().mockResolvedValue(undefined);
    renderWithTheme(<AddTag addTag={addTag} existingTags={['ATTACHED']} />);

    fireEvent.focus(screen.getByRole('combobox'));
    expect(
      await screen.findByRole('option', { name: 'tag-new' })
    ).toBeVisible();
    expect(
      screen.queryByRole('option', { name: 'attached' })
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'tag-new' },
    });
    expect(
      screen.queryByRole('option', { name: 'Add "tag-new"' })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'tag-new' }));

    await waitFor(() =>
      expect(queryMocks.updateTagsSuggestionsData).toHaveBeenCalled()
    );
    expect(queryMocks.useAllTagsQuery).toHaveBeenCalledWith(true);
    expect(addTag).toHaveBeenCalledWith('tag-new');
  });

  it('does not offer whitespace-only labels', () => {
    renderWithTheme(<AddTag addTag={vi.fn()} existingTags={[]} />);
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: '   ' },
    });

    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });
});
