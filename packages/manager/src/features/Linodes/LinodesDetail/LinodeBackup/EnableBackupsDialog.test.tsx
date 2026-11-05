import { linodeFactory } from '@linode/utilities';
import * as React from 'react';

import { DISK_ENCRYPTION_BACKUPS_CAVEAT_COPY } from 'src/components/Encryption/constants';
import { typeFactory } from 'src/factories/types';
import { PRICES_RELOAD_ERROR_NOTICE_TEXT } from 'src/utilities/pricing/constants';
import { renderWithTheme } from 'src/utilities/testHelpers';

import { EnableBackupsDialog } from './EnableBackupsDialog';

const queryMocks = vi.hoisted(() => ({
  useLinodeQuery: vi.fn().mockReturnValue({
    data: undefined,
  }),
  useRegionsQuery: vi.fn().mockReturnValue({
    data: [],
  }),
  useTypeQuery: vi.fn().mockReturnValue({
    data: undefined,
  }),
}));

vi.mock('@linode/queries', async () => {
  const actual = await vi.importActual('@linode/queries');
  return {
    ...actual,
    useLinodeQuery: queryMocks.useLinodeQuery,
    useRegionsQuery: queryMocks.useRegionsQuery,
    useTypeQuery: queryMocks.useTypeQuery,
  };
});

describe('EnableBackupsDialog component', () => {
  beforeEach(() => {
    queryMocks.useTypeQuery.mockReturnValue({
      data: typeFactory.build({
        addons: {
          backups: {
            price: {
              hourly: 0.004,
              monthly: 2.5,
            },
            region_prices: [
              {
                hourly: 0,
                id: 'es-mad',
                monthly: 0,
              },
            ],
          },
        },
        id: 'mock-linode-type',
        label: 'Mock Linode Type',
      }),
    });
  });

  it('Displays the monthly backup price', async () => {
    queryMocks.useLinodeQuery.mockReturnValue({
      data: linodeFactory.build({
        id: 1,
        label: 'Mock Linode',
        region: 'us-east',
        type: 'mock-linode-type',
      }),
    });

    const { findByText } = renderWithTheme(
      <EnableBackupsDialog linodeId={1} onClose={vi.fn()} open={true} />
    );

    // Confirm that the user is warned that they will be billed, and that the correct
    // price is displayed.
    expect(await findByText(/Backups are not encrypted\./)).toHaveTextContent(
      /Enabling Backups on your Linode will add .* to your monthly bill/
    );
    expect(await findByText('$2.50')).toBeVisible();
  });

  it('Displays the monthly backup price when the price is $0', async () => {
    queryMocks.useLinodeQuery.mockReturnValue({
      data: linodeFactory.build({
        id: 1,
        label: 'Mock Linode',
        region: 'es-mad',
        type: 'mock-linode-type',
      }),
    });

    const { findByText, getByTestId, queryByText } = renderWithTheme(
      <EnableBackupsDialog linodeId={1} onClose={vi.fn()} open={true} />
    );

    // Confirm that the user is warned that they will be billed, and that $0.00
    // is shown.
    expect(await findByText(/Backups are not encrypted\./)).toHaveTextContent(
      /Enabling Backups on your Linode will add .* to your monthly bill/
    );
    expect(await findByText('$0.00')).toBeVisible();

    // Confirm that error message is not present.
    expect(queryByText(PRICES_RELOAD_ERROR_NOTICE_TEXT)).toBeNull();

    // Confirm that "Enable Backups" button is enabled.
    expect(getByTestId('confirm-enable-backups')).toBeEnabled();
  });

  it('Displays an error when backup price cannot be determined', async () => {
    queryMocks.useTypeQuery.mockReturnValue({
      data: undefined,
    });

    queryMocks.useLinodeQuery.mockReturnValue({
      data: linodeFactory.build({
        id: 1,
        label: 'Mock Linode',
        region: 'es-mad',
        type: 'mock-linode-type',
      }),
    });

    const { findByText, getByTestId } = renderWithTheme(
      <EnableBackupsDialog linodeId={1} onClose={vi.fn()} open={true} />
    );

    // Confirm that error message is not present.
    expect(await findByText(PRICES_RELOAD_ERROR_NOTICE_TEXT)).toBeVisible();

    // Confirm that "Enable Backups" button is disabled.
    expect(getByTestId('confirm-enable-backups')).toBeDisabled();
  });

  it.each([false, true])(
    'keeps the encryption disclosure without a warning when the disk encryption flag is %s',
    (linodeDiskEncryption) => {
      queryMocks.useLinodeQuery.mockReturnValue({
        data: linodeFactory.build({
          id: 1,
          region: 'us-east',
          type: 'mock-linode-type',
        }),
      });

      const { getByText, queryByTestId, queryByText } = renderWithTheme(
        <EnableBackupsDialog linodeId={1} onClose={vi.fn()} open={true} />,
        { flags: { linodeDiskEncryption } }
      );

      expect(getByText(/Backups are not encrypted\./)).toBeVisible();
      expect(
        queryByText(DISK_ENCRYPTION_BACKUPS_CAVEAT_COPY)
      ).not.toBeInTheDocument();
      expect(queryByTestId('notice-warning')).not.toBeInTheDocument();
    }
  );
});
