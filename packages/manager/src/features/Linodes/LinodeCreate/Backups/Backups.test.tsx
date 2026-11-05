import { regionFactory } from '@linode/utilities';
import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { useFormContext, useWatch } from 'react-hook-form';

import { accountSettingsFactory, typeFactory } from 'src/factories';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { Backups } from './Backups';

import type { LinodeCreateFormValues } from '../utilities';

const BackupsWithFormValue = ({ regionIds = [] }: { regionIds?: string[] }) => {
  const { register } = useFormContext<LinodeCreateFormValues>();
  const enabled = useWatch<LinodeCreateFormValues>({ name: 'backups_enabled' });

  return (
    <>
      {regionIds.length > 0 && (
        <select aria-label="Region" {...register('region')}>
          {regionIds.map((regionId) => (
            <option key={regionId} value={regionId}>
              {regionId}
            </option>
          ))}
        </select>
      )}
      <Backups />
      <output aria-label="Backup form value">{String(enabled)}</output>
    </>
  );
};

const queryMocks = vi.hoisted(() => ({
  userPermissions: vi.fn(() => ({
    data: {
      create_linode: false,
    },
  })),
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual('@tanstack/react-router');
  return {
    ...actual,
  };
});

vi.mock('src/features/IAM/hooks/usePermissions', () => ({
  usePermissions: queryMocks.userPermissions,
}));

describe('Linode Create Backups Addon', () => {
  beforeEach(() => {
    queryMocks.userPermissions.mockReturnValue({
      data: { create_linode: false },
    });
    server.use(
      http.get('*/v4*/account/settings', () =>
        HttpResponse.json(
          accountSettingsFactory.build({ backups_enabled: false })
        )
      )
    );
  });

  it('should render the automated backups label, recommendation, and description', () => {
    const { getByLabelText, getByText } = renderWithThemeAndHookFormContext({
      component: <BackupsWithFormValue />,
      useFormOptions: { defaultValues: { backups_enabled: true } },
    });

    const checkbox = getByLabelText('Automated VM Backups', { exact: false });

    expect(checkbox).toBeChecked();
    expect(getByLabelText('Backup form value')).toHaveTextContent('true');
    expect(getByText('Recommended')).toBeVisible();
    expect(
      getByText('Protect your deployment against host failures', {
        exact: false,
      })
    ).toBeVisible();
  });

  it.each(['monthly', 'hourly'] as const)(
    'renders the selected plan backup price for %s billing',
    async (billing) => {
      const type = typeFactory.build({
        addons: {
          backups: {
            price: { monthly: 2, hourly: 0.018 },
            region_prices: [],
          },
        },
      });

      server.use(
        http.get('*/v4/linode/types/*', () => HttpResponse.json(type))
      );

      const { findByText } = renderWithThemeAndHookFormContext({
        component: <Backups />,
        useFormOptions: {
          defaultValues: { region: 'us-ord', type: type.id },
        },
        options: {
          flags: {
            computePricing: {
              activeBillingPlanMatchers: [],
              banner: { learnMoreLink: '', text: '' },
              billing,
            },
          },
        },
      });

      expect(
        await findByText(
          billing === 'monthly' ? '$2.00/mo ($0.018/hr)' : '$0.018/hr'
        )
      ).toBeVisible();
    }
  );

  it('updates the backup selection when clicked', async () => {
    queryMocks.userPermissions.mockReturnValue({
      data: { create_linode: true },
    });

    const { getByLabelText, getByRole, getByText, queryByText } =
      renderWithThemeAndHookFormContext({
        component: <BackupsWithFormValue />,
        useFormOptions: { defaultValues: { backups_enabled: false } },
      });

    const checkbox = getByRole('checkbox');

    expect(getByText('Data Loss Risk:')).toBeVisible();

    await userEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(getByLabelText('Backup form value')).toHaveTextContent('true');
    expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();

    await userEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(getByLabelText('Backup form value')).toHaveTextContent('false');
    expect(getByText('Data Loss Risk:')).toBeVisible();
  });

  it('does not show the data-loss warning when permissions disable the checkbox', () => {
    const { getByRole, queryByText } = renderWithThemeAndHookFormContext({
      component: <Backups />,
      useFormOptions: { defaultValues: { backups_enabled: false } },
    });

    expect(getByRole('checkbox')).toBeDisabled();
    expect(getByRole('checkbox')).not.toBeChecked();
    expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();
  });

  it('should be disabled if the user does not have create_linode permission', async () => {
    const { getByRole } =
      renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
        component: <Backups />,
      });

    const checkbox = getByRole('checkbox');
    expect(checkbox).toBeDisabled();
  });

  it('should be enabled if the user has create_linode permission', async () => {
    queryMocks.userPermissions.mockReturnValue({
      data: {
        create_linode: true,
      },
    });

    const { getByRole } =
      renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
        component: <Backups />,
      });

    const checkbox = getByRole('checkbox');
    expect(checkbox).toBeEnabled();
  });

  it('should get its value from the form context', () => {
    queryMocks.userPermissions.mockReturnValue({
      data: { create_linode: true },
    });

    const { getByRole } =
      renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
        component: <Backups />,
        useFormOptions: { defaultValues: { backups_enabled: true } },
      });

    const checkbox = getByRole('checkbox');

    expect(checkbox).toBeEnabled();
    expect(checkbox).toBeChecked();
  });

  it('should render special copy, be checked, and be disabled if account backups are enabled', async () => {
    server.use(
      http.get('*/v4*/account/settings', () => {
        return HttpResponse.json(
          accountSettingsFactory.build({ backups_enabled: true })
        );
      })
    );

    const { findByText, getByLabelText, getByRole } =
      renderWithThemeAndHookFormContext({
        component: <BackupsWithFormValue />,
        useFormOptions: { defaultValues: { backups_enabled: false } },
      });

    const checkbox = getByRole('checkbox');

    await findByText('Automatic backups are enabled for your account', {
      exact: false,
    });

    expect(
      await findByText('Backups are not encrypted.', { exact: false })
    ).toBeVisible();
    expect(checkbox).toBeDisabled();
    expect(checkbox).toBeChecked();
    expect(getByLabelText('Backup form value')).toHaveTextContent('false');
  });

  it('should be disabled if a distributed region is selected', async () => {
    const region = regionFactory.build({ site_type: 'distributed' });

    server.use(
      http.get('*/v4*/regions', () => {
        return HttpResponse.json(makeResourcePage([region]));
      })
    );

    const { findByText, getByLabelText, getByRole } =
      renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
        component: <BackupsWithFormValue />,
        useFormOptions: {
          defaultValues: { region: region.id, backups_enabled: true },
        },
      });

    const checkbox = getByRole('checkbox');

    await waitFor(() => {
      expect(checkbox).toBeDisabled();
    });
    expect(
      await findByText('Backups are not available for distributed regions.')
    ).toBeVisible();
    expect(checkbox).not.toBeChecked();
    expect(getByLabelText('Backup form value')).toHaveTextContent('true');
  });

  it.each([false, true])(
    'keeps account and region overrides display-only when account backups are %s',
    async (accountBackupsEnabled) => {
      const coreRegion = regionFactory.build({
        id: 'us-ord',
        site_type: 'core',
      });
      const distributedRegion = regionFactory.build({
        id: 'us-sea-1',
        site_type: 'distributed',
      });

      queryMocks.userPermissions.mockReturnValue({
        data: { create_linode: true },
      });
      server.use(
        http.get('*/v4*/regions', () =>
          HttpResponse.json(makeResourcePage([coreRegion, distributedRegion]))
        ),
        http.get('*/v4*/account/settings', () =>
          HttpResponse.json(
            accountSettingsFactory.build({
              backups_enabled: accountBackupsEnabled,
            })
          )
        )
      );

      const { findByText, getByLabelText, getByRole, queryByText } =
        renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
          component: (
            <BackupsWithFormValue
              regionIds={[coreRegion.id, distributedRegion.id]}
            />
          ),
          useFormOptions: {
            defaultValues: { region: coreRegion.id, backups_enabled: true },
          },
        });

      const checkbox = getByRole('checkbox');
      const regionSelect = getByRole('combobox', { name: 'Region' });

      expect(checkbox).toBeChecked();
      expect(getByLabelText('Backup form value')).toHaveTextContent('true');
      expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();

      await userEvent.selectOptions(regionSelect, distributedRegion.id);

      expect(
        await findByText('Backups are not available for distributed regions.')
      ).toBeVisible();
      expect(checkbox).toBeDisabled();
      expect(checkbox).not.toBeChecked();
      expect(getByLabelText('Backup form value')).toHaveTextContent('true');
      expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();

      await userEvent.selectOptions(regionSelect, coreRegion.id);

      expect(
        queryByText('Backups are not available for distributed regions.')
      ).not.toBeInTheDocument();
      expect(getByLabelText('Backup form value')).toHaveTextContent('true');

      if (accountBackupsEnabled) {
        expect(checkbox).toBeChecked();
        expect(checkbox).toBeDisabled();
        expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();
      } else {
        expect(checkbox).toBeChecked();
        expect(checkbox).toBeEnabled();
        expect(queryByText('Data Loss Risk:')).not.toBeInTheDocument();
      }
    }
  );

  it('keeps the encryption disclosure in the description without a separate warning', () => {
    const { getByText, queryByText } =
      renderWithThemeAndHookFormContext<LinodeCreateFormValues>({
        component: <Backups />,
        useFormOptions: {
          defaultValues: { backups_enabled: true, disk_encryption: 'enabled' },
        },
      });

    expect(
      queryByText('Virtual Machine Backups are not encrypted.')
    ).not.toBeInTheDocument();
    expect(
      getByText('Backups are not encrypted.', { exact: false })
    ).toBeVisible();
  });
});
