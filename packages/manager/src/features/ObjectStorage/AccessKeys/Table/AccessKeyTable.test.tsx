import * as React from 'react';

import { useRegionLabelLookup } from 'src/features/ObjectStorage/shared/hooks/useRegionLabelLookup';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { AccessKeyTable } from './AccessKeyTable';

import type { AccessKeyTableProps } from './AccessKeyTable';

vi.mock('src/features/ObjectStorage/shared/hooks/useRegionLabelLookup', () => ({
  useRegionLabelLookup: vi.fn(),
}));

describe('ObjectStorageKeyTable', () => {
  const regionLabelLookupResult: ReturnType<typeof useRegionLabelLookup> = {
    errors: null,
    isError: false,
    isLoading: false,
    regionLabelLookup: {
      get: (regionId) => regionId,
    },
  };

  const props: AccessKeyTableProps = {
    data: [],
    error: undefined,
    isLoading: false,
    isRestrictedUser: false,
    openRevokeDialog: vi.fn(),
  };

  beforeEach(() => {
    vi.mocked(useRegionLabelLookup).mockReturnValue(regionLabelLookupResult);
  });

  it('it includes a header with "Label" and "Access Key" cells', () => {
    const { getByText } = renderWithTheme(<AccessKeyTable {...props} />);
    getByText('Label');
    getByText('Access Key');
  });

  it('returns a loading state when loading', () => {
    const { getByTestId } = renderWithTheme(
      <AccessKeyTable {...props} isLoading={true} />
    );
    getByTestId('table-row-loading');
  });

  it('returns a loading state when region labels are loading', () => {
    vi.mocked(useRegionLabelLookup).mockReturnValue({
      ...regionLabelLookupResult,
      isLoading: true,
    });

    const { getByTestId } = renderWithTheme(<AccessKeyTable {...props} />);

    getByTestId('table-row-loading');
  });

  it('returns an error state when there is an error', () => {
    const { getByText } = renderWithTheme(
      <AccessKeyTable {...props} error={[{ reason: 'oops' }]} />
    );
    getByText('We were unable to load your Access Keys.');
  });

  it('returns an empty state if there are no access keys', () => {
    const { getByText } = renderWithTheme(
      <AccessKeyTable {...props} data={[]} />
    );
    getByText('No items to display.');
  });
});
