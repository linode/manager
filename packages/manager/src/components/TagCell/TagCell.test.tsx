import { fireEvent, screen, waitFor } from '@testing-library/react';
import React from 'react';

import { renderWithTheme } from 'src/utilities/testHelpers';

import { TagCell } from './TagCell';

const queryMocks = vi.hoisted(() => ({
  usePermissions: vi.fn(),
}));

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.usePermissions,
}));

describe('TagCell Component', () => {
  const tags = ['tag1', 'tag2'];
  const updateTags = vi.fn(() => Promise.resolve());

  beforeEach(() => {
    queryMocks.usePermissions.mockReturnValue({
      data: { is_account_admin: true },
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Add a tag button', () => {
    it('is disabled when the user is not an account admin', () => {
      queryMocks.usePermissions.mockReturnValue({
        data: { is_account_admin: false },
      });
      const { getByTestId } = renderWithTheme(
        <TagCell tags={tags} updateTags={updateTags} view="panel" />
      );
      expect(getByTestId('button')).toHaveAttribute('aria-disabled', 'true');
    });

    it('is enabled when the user is an account admin', () => {
      const { getByTestId } = renderWithTheme(
        <TagCell tags={tags} updateTags={updateTags} view="panel" />
      );
      expect(getByTestId('button')).not.toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('shows a tooltip explaining why it is disabled', async () => {
      queryMocks.usePermissions.mockReturnValue({
        data: { is_account_admin: false },
      });
      const { getByTestId } = renderWithTheme(
        <TagCell
          entity="Linode"
          tags={tags}
          updateTags={updateTags}
          view="panel"
        />
      );

      fireEvent.mouseOver(getByTestId('button'));

      await waitFor(() => {
        expect(screen.getByRole('tooltip')).toBeInTheDocument();
      });

      expect(
        screen.getByText(
          'You must be an unrestricted User in order to add or modify tags on a Linode.'
        )
      ).toBeVisible();
    });
  });

  describe('Tags', () => {
    it('cannot be deleted when disabled', () => {
      renderWithTheme(
        <TagCell disabled tags={tags} updateTags={updateTags} view="panel" />
      );

      expect(
        screen.queryByLabelText("Delete Tag 'tag1'")
      ).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Search for Tag 'tag1'")).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('can be deleted when not disabled', async () => {
      renderWithTheme(
        <TagCell tags={tags} updateTags={updateTags} view="panel" />
      );
      expect(
        screen.queryByLabelText("Search for Tag 'tag1'")
      ).not.toHaveAttribute('aria-disabled', 'true');

      fireEvent.click(screen.getByLabelText("Delete Tag 'tag1'"));

      await waitFor(() => {
        expect(updateTags).toHaveBeenCalledWith(['tag2']);
      });
    });
  });
});
