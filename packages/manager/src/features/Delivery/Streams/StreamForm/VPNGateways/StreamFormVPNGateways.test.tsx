import { type Stream, streamStatus, streamType } from '@linode/api-v4';
import { regionFactory } from '@linode/utilities';
import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { streamFactory } from 'src/factories';
import { vpnGatewayFactory } from 'src/factories/vpngateways';
import { makeResourcePage } from 'src/mocks/serverHandlers';
import { http, HttpResponse, server } from 'src/mocks/testServer';
import { renderWithThemeAndHookFormContext } from 'src/utilities/testHelpers';

import { StreamFormVPNGateways } from './StreamFormVPNGateways';

import type { StreamType, VPNGateway } from '@linode/api-v4';
import type { FormMode } from 'src/features/Delivery/Shared/types';

type LogsKey = keyof VPNGateway['logs'];

interface StreamTypeCase {
  label: string;
  logsKey: LogsKey;
  otherLogsKey: LogsKey;
  otherType: StreamType;
  type: StreamType;
}

const streamTypeCases: StreamTypeCase[] = [
  {
    label: 'VPN Gateway IPSec Logs',
    logsKey: 'ipsec_enabled',
    otherLogsKey: 'bgp_enabled',
    otherType: streamType.VPNGW_BGP,
    type: streamType.VPNGW_IPSec,
  },
  {
    label: 'VPN Gateway BGP Logs',
    logsKey: 'bgp_enabled',
    otherLogsKey: 'ipsec_enabled',
    otherType: streamType.VPNGW_IPSec,
    type: streamType.VPNGW_BGP,
  },
];

const loadingTestId = 'circle-progress';
const vpnGatewaysUrl = '*/networking/vpngateways';
const vpnGatewayUrl = '*/networking/vpngateways/:id';

const regions = [
  regionFactory.build({
    id: 'us-southeast',
    label: 'Atlanta, GA',
    country: 'us',
  }),
  regionFactory.build({
    id: 'us-chicago',
    label: 'Chicago, IL',
    country: 'us',
  }),
  regionFactory.build({ id: 'nl-ams', label: 'Amsterdam', country: 'nl' }),
  regionFactory.build({ id: 'us-east', label: 'Newark, NJ', country: 'us' }),
  // Region without any VPN gateway - must not be listed in the region filter.
  regionFactory.build({ id: 'ap-south', label: 'Singapore', country: 'sg' }),
];

const vpnGateways = [
  { id: 1, label: 'vpn-gw-atlanta', region: 'us-southeast', enabled: false },
  { id: 2, label: 'vpn-gw-chicago', region: 'us-chicago', enabled: true },
  { id: 3, label: 'vpn-gw-amsterdam', region: 'nl-ams', enabled: true },
  { id: 4, label: 'vpn-gw-newark', region: 'us-east', enabled: true },
].map(({ enabled, ...vpnGateway }) =>
  vpnGatewayFactory.build({
    ...vpnGateway,
    logs: {
      audit_enabled: false,
      bgp_enabled: enabled,
      ipsec_enabled: enabled,
    },
  })
);

interface RenderOptions {
  isLoggingSwitchEnabled?: boolean;
  mode?: FormMode;
  streamId?: number;
  streams?: Stream[];
  type: StreamType;
  vpnGatewayIds?: number[];
  vpnGateways: VPNGateway[];
}

const renderComponent = async ({
  isLoggingSwitchEnabled = false,
  mode = 'create',
  streamId,
  streams = [],
  type,
  vpnGatewayIds = [],
  vpnGateways,
}: RenderOptions) => {
  server.use(
    http.get(vpnGatewaysUrl, () => {
      return HttpResponse.json(makeResourcePage(vpnGateways));
    }),
    http.get('*/regions', () => {
      return HttpResponse.json(makeResourcePage(regions));
    }),
    http.get('*/monitor/streams', () => {
      return HttpResponse.json(makeResourcePage(streams));
    })
  );

  const utils = renderWithThemeAndHookFormContext({
    component: <StreamFormVPNGateways mode={mode} streamId={streamId} />,
    options: {
      flags: {
        aclpLogs: {
          vpnGatewayEnabled: true,
          vpnGatewayLoggingSwitchEnabled: isLoggingSwitchEnabled,
        },
      },
    },
    useFormOptions: {
      defaultValues: {
        stream: {
          type,
          details: {
            vpn_gateway_ids: vpnGatewayIds,
          },
        },
      },
    },
  });

  const loadingElement = utils.queryByTestId(loadingTestId);
  expect(loadingElement).toBeInTheDocument();
  await waitForElementToBeRemoved(loadingElement);

  return utils;
};

const getColumnValuesFromTable = (column = 1) => {
  return within(screen.getByTestId('vpn-gateways-table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => {
      const cells = within(row).getAllByRole('cell');
      return cells[column]?.textContent?.trim();
    });
};

const getHeaderCheckbox = () =>
  within(screen.getByLabelText('Toggle all VPN gateways')).getByRole(
    'checkbox'
  );

const getCheckboxByVPNGatewayName = (vpnGatewayName: string) =>
  within(
    screen.getByLabelText(`Toggle ${vpnGatewayName} VPN gateway`)
  ).getByRole('checkbox');

const getLoggingToggleByVPNGatewayName = (vpnGatewayName: string) =>
  within(
    screen.getByLabelText(`Toggle logging for ${vpnGatewayName} VPN gateway`)
  ).getByRole('switch');

const expectCheckboxStateToBe = (
  checkbox: HTMLElement,
  state: 'checked' | 'indeterminate' | 'unchecked'
) => {
  if (state === 'checked') {
    expect(checkbox).toBeChecked();
  } else if (state === 'unchecked') {
    expect(checkbox).not.toBeChecked();
  } else {
    expect(checkbox.getAttribute('data-indeterminate')).toEqual('true');
  }
};

const mockUpdateVPNGateway = () => {
  const updateVPNGatewaySpy = vi.fn();

  server.use(
    http.put(vpnGatewayUrl, async ({ params, request }) => {
      const payload = (await request.json()) as Partial<VPNGateway>;
      updateVPNGatewaySpy(Number(params.id), payload);

      return HttpResponse.json(
        vpnGatewayFactory.build({ id: Number(params.id), ...payload })
      );
    })
  );

  return updateVPNGatewaySpy;
};

describe.each(streamTypeCases)(
  'StreamFormVPNGateways for $label',
  (testCase) => {
    const { logsKey, otherLogsKey, otherType, type } = testCase;

    it('should render all VPN gateways sorted by name with region labels', async () => {
      await renderComponent({ type, vpnGateways });

      expect(screen.getByText('VPN Gateways')).toBeVisible();
      expect(getColumnValuesFromTable(1)).toEqual([
        'vpn-gw-amsterdam',
        'vpn-gw-atlanta',
        'vpn-gw-chicago',
        'vpn-gw-newark',
      ]);
      expect(getColumnValuesFromTable(2)).toEqual([
        'NL, Amsterdam (nl-ams)',
        'US, Atlanta, GA (us-southeast)',
        'US, Chicago, IL (us-chicago)',
        'US, Newark, NJ (us-east)',
      ]);
    });

    it(`should display logging status based on "${logsKey}"`, async () => {
      await renderComponent({ type, vpnGateways });

      expect(getColumnValuesFromTable(3)).toEqual([
        'Enabled',
        'Disabled',
        'Enabled',
        'Enabled',
      ]);
    });

    it('should render "No items to display." when there are no VPN gateways', async () => {
      await renderComponent({ type, vpnGateways: [] });

      expect(screen.getByText('No items to display.')).toBeVisible();
      expect(getHeaderCheckbox()).toBeDisabled();
    });

    describe('when VPN gateways request fails', () => {
      it('should render error state', async () => {
        server.use(
          http.get(vpnGatewaysUrl, () => {
            return HttpResponse.json(
              { errors: [{ reason: 'Not found' }] },
              { status: 404 }
            );
          }),
          http.get('*/monitor/streams', () => {
            return HttpResponse.json(makeResourcePage([]));
          })
        );

        renderWithThemeAndHookFormContext({
          component: <StreamFormVPNGateways mode="create" />,
          useFormOptions: {
            defaultValues: {
              stream: { type, details: { vpn_gateway_ids: [] } },
            },
          },
        });

        expect(
          await screen.findByText(
            'There was an error retrieving your VPN gateways. Please reload and try again.'
          )
        ).toBeVisible();
        expect(
          screen.queryByTestId('vpn-gateways-table')
        ).not.toBeInTheDocument();
      });
    });

    describe('when streams request fails', () => {
      it('should render error state', async () => {
        server.use(
          http.get(vpnGatewaysUrl, () => {
            return HttpResponse.json(makeResourcePage(vpnGateways));
          }),
          http.get('*/monitor/streams', () => {
            return HttpResponse.json(
              { errors: [{ reason: 'Not found' }] },
              { status: 404 }
            );
          })
        );

        renderWithThemeAndHookFormContext({
          component: <StreamFormVPNGateways mode="create" />,
          useFormOptions: {
            defaultValues: {
              stream: { type, details: { vpn_gateway_ids: [] } },
            },
          },
        });

        expect(
          await screen.findByText(
            'There was an error retrieving streams. Please reload and try again.'
          )
        ).toBeVisible();
        expect(
          screen.queryByTestId('vpn-gateways-table')
        ).not.toBeInTheDocument();
      });
    });

    describe('given filters', () => {
      it('should filter VPN gateways by name', async () => {
        await renderComponent({ type, vpnGateways });
        const input = screen.getByPlaceholderText('Search for a vpn gateway');

        await userEvent.click(input);
        await userEvent.type(input, 'chicago');

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual(['vpn-gw-chicago'])
        );
      });

      it('should filter VPN gateways by region with search input', async () => {
        await renderComponent({ type, vpnGateways });
        const input = screen.getByPlaceholderText('Search for a vpn gateway');

        await userEvent.click(input);
        await userEvent.type(input, 'us-');

        await waitFor(() =>
          expect(getColumnValuesFromTable(2)).toEqual([
            'US, Atlanta, GA (us-southeast)',
            'US, Chicago, IL (us-chicago)',
            'US, Newark, NJ (us-east)',
          ])
        );
      });

      it('should filter VPN gateways by logging status with search input', async () => {
        await renderComponent({ type, vpnGateways });
        const input = screen.getByPlaceholderText('Search for a vpn gateway');

        await userEvent.click(input);
        await userEvent.type(input, 'disabled');

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual(['vpn-gw-atlanta'])
        );
      });

      it('should render "No items to display." when no VPN gateway matches search', async () => {
        await renderComponent({ type, vpnGateways });
        const input = screen.getByPlaceholderText('Search for a vpn gateway');

        await userEvent.click(input);
        await userEvent.type(input, 'non-existing-gateway');

        await waitFor(() =>
          expect(screen.getByText('No items to display.')).toBeVisible()
        );
      });

      it('should filter VPN gateways by logging status with autocomplete', async () => {
        await renderComponent({ type, vpnGateways });
        const input = screen.getByPlaceholderText('Logging Status');

        // Enabled filter option
        await userEvent.click(input);
        await userEvent.click(
          await screen.findByRole('option', { name: 'Enabled' })
        );

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual([
            'vpn-gw-amsterdam',
            'vpn-gw-chicago',
            'vpn-gw-newark',
          ])
        );

        // Disabled filter option
        await userEvent.click(input);
        await userEvent.click(
          await screen.findByRole('option', { name: 'Disabled' })
        );

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual(['vpn-gw-atlanta'])
        );
      });

      it('should filter VPN gateways by region with region select', async () => {
        await renderComponent({ type, vpnGateways });
        const regionSelect = screen.getByPlaceholderText('Select a Region');

        await userEvent.click(regionSelect);
        await userEvent.click(
          await screen.findByRole('option', {
            name: 'US, Chicago, IL (us-chicago)',
          })
        );

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual(['vpn-gw-chicago'])
        );
      });

      it('should only list regions that have VPN gateways in region select', async () => {
        await renderComponent({ type, vpnGateways });
        const regionSelect = screen.getByPlaceholderText('Select a Region');

        await userEvent.click(regionSelect);

        const regionOptions = await screen.findAllByRole('option');
        const regionOptionLabels = regionOptions.map(
          ({ textContent }) => textContent
        );

        expect(regionOptionLabels).toEqual([
          'US, Atlanta, GA (us-southeast)',
          'US, Chicago, IL (us-chicago)',
          'US, Newark, NJ (us-east)',
          'NL, Amsterdam (nl-ams)',
        ]);
      });
    });

    describe('given sorting', () => {
      it('should sort VPN gateways by name in descending order when name header is clicked', async () => {
        await renderComponent({ type, vpnGateways });

        await userEvent.click(
          screen.getByRole('columnheader', { name: 'VPN Gateway' })
        );

        expect(getColumnValuesFromTable()).toEqual([
          'vpn-gw-newark',
          'vpn-gw-chicago',
          'vpn-gw-atlanta',
          'vpn-gw-amsterdam',
        ]);
      });

      it('should sort VPN gateways by region id when region header is clicked', async () => {
        await renderComponent({ type, vpnGateways });
        const regionHeader = screen.getByRole('columnheader', {
          name: 'Region',
        });

        await userEvent.click(regionHeader);

        expect(getColumnValuesFromTable(2)).toEqual([
          'NL, Amsterdam (nl-ams)',
          'US, Chicago, IL (us-chicago)',
          'US, Newark, NJ (us-east)',
          'US, Atlanta, GA (us-southeast)',
        ]);

        await userEvent.click(regionHeader);

        expect(getColumnValuesFromTable(2)).toEqual([
          'US, Atlanta, GA (us-southeast)',
          'US, Newark, NJ (us-east)',
          'US, Chicago, IL (us-chicago)',
          'NL, Amsterdam (nl-ams)',
        ]);
      });

      it('should keep checkboxes selection after sorting', async () => {
        await renderComponent({ type, vpnGateways });
        const chicagoCheckbox = getCheckboxByVPNGatewayName('vpn-gw-chicago');
        const amsterdamCheckbox =
          getCheckboxByVPNGatewayName('vpn-gw-amsterdam');

        await userEvent.click(amsterdamCheckbox);
        expect(amsterdamCheckbox).toBeChecked();
        expect(chicagoCheckbox).not.toBeChecked();

        await userEvent.click(
          screen.getByRole('columnheader', { name: 'VPN Gateway' })
        );

        expect(getCheckboxByVPNGatewayName('vpn-gw-amsterdam')).toBeChecked();
        expect(getCheckboxByVPNGatewayName('vpn-gw-chicago')).not.toBeChecked();
      });
    });

    describe('given selection checkboxes', () => {
      it(`should disable checkboxes of VPN gateways with "${logsKey}" disabled`, async () => {
        await renderComponent({ type, vpnGateways });

        expect(getCheckboxByVPNGatewayName('vpn-gw-atlanta')).toBeDisabled();
        expect(getCheckboxByVPNGatewayName('vpn-gw-amsterdam')).toBeEnabled();
        expect(getCheckboxByVPNGatewayName('vpn-gw-chicago')).toBeEnabled();
        expect(getCheckboxByVPNGatewayName('vpn-gw-newark')).toBeEnabled();
      });

      it('should toggle VPN gateway checkboxes and update header checkbox', async () => {
        await renderComponent({ type, vpnGateways });
        const headerCheckbox = getHeaderCheckbox();
        const amsterdamCheckbox =
          getCheckboxByVPNGatewayName('vpn-gw-amsterdam');
        const chicagoCheckbox = getCheckboxByVPNGatewayName('vpn-gw-chicago');
        const newarkCheckbox = getCheckboxByVPNGatewayName('vpn-gw-newark');

        expectCheckboxStateToBe(headerCheckbox, 'unchecked');

        await userEvent.click(chicagoCheckbox);
        expect(chicagoCheckbox).toBeChecked();
        expectCheckboxStateToBe(headerCheckbox, 'indeterminate');

        await userEvent.click(chicagoCheckbox);
        expect(chicagoCheckbox).not.toBeChecked();
        expectCheckboxStateToBe(headerCheckbox, 'unchecked');

        await userEvent.click(chicagoCheckbox);
        await userEvent.click(amsterdamCheckbox);
        await userEvent.click(newarkCheckbox);
        expectCheckboxStateToBe(headerCheckbox, 'checked');
      });

      it('should select and deselect all eligible VPN gateways with header checkbox', async () => {
        await renderComponent({ type, vpnGateways });
        const headerCheckbox = getHeaderCheckbox();
        const atlantaCheckbox = getCheckboxByVPNGatewayName('vpn-gw-atlanta');
        const amsterdamCheckbox =
          getCheckboxByVPNGatewayName('vpn-gw-amsterdam');
        const chicagoCheckbox = getCheckboxByVPNGatewayName('vpn-gw-chicago');
        const newarkCheckbox = getCheckboxByVPNGatewayName('vpn-gw-newark');

        // Select all
        await userEvent.click(headerCheckbox);
        expect(headerCheckbox).toBeChecked();
        expect(atlantaCheckbox).toBeDisabled();
        expect(atlantaCheckbox).not.toBeChecked();
        expect(amsterdamCheckbox).toBeChecked();
        expect(chicagoCheckbox).toBeChecked();
        expect(newarkCheckbox).toBeChecked();

        // Deselect all
        await userEvent.click(headerCheckbox);
        expect(headerCheckbox).not.toBeChecked();
        expect(amsterdamCheckbox).not.toBeChecked();
        expect(chicagoCheckbox).not.toBeChecked();
        expect(newarkCheckbox).not.toBeChecked();
      });

      it(`should disable checkbox of VPN gateway with only "${otherLogsKey}" enabled`, async () => {
        await renderComponent({
          type,
          vpnGateways: vpnGateways.map((vpnGateway) =>
            vpnGateway.id === 2
              ? {
                  ...vpnGateway,
                  logs: { ...vpnGateway.logs, [logsKey]: false },
                }
              : vpnGateway
          ),
        });

        expect(getCheckboxByVPNGatewayName('vpn-gw-chicago')).toBeDisabled();
      });

      it(`should disable header checkbox when no VPN gateway has "${logsKey}" enabled`, async () => {
        await renderComponent({
          type,
          vpnGateways: vpnGateways.map((vpnGateway) => ({
            ...vpnGateway,
            logs: { ...vpnGateway.logs, [logsKey]: false },
          })),
        });

        expect(getHeaderCheckbox()).toBeDisabled();
      });
    });

    describe('when form has already selected VPN gateways', () => {
      it('should render table with properly selected VPN gateways', async () => {
        await renderComponent({ type, vpnGateways, vpnGatewayIds: [2] });

        expectCheckboxStateToBe(getHeaderCheckbox(), 'indeterminate');
        expect(getCheckboxByVPNGatewayName('vpn-gw-atlanta')).not.toBeChecked();
        expect(getCheckboxByVPNGatewayName('vpn-gw-chicago')).toBeChecked();
        expect(
          getCheckboxByVPNGatewayName('vpn-gw-amsterdam')
        ).not.toBeChecked();
        expect(getCheckboxByVPNGatewayName('vpn-gw-newark')).not.toBeChecked();
      });

      describe(`and some of them no longer have "${logsKey}" enabled`, () => {
        it('should remove non-eligible VPN gateways from selection', async () => {
          await renderComponent({
            type,
            vpnGateways,
            // vpn-gw-atlanta (id: 1) has logging disabled for this stream type
            vpnGatewayIds: [1, 2, 3, 4],
          });

          await waitFor(() => {
            expectCheckboxStateToBe(getHeaderCheckbox(), 'checked');
          });
          expect(
            getCheckboxByVPNGatewayName('vpn-gw-atlanta')
          ).not.toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-chicago')).toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-amsterdam')).toBeChecked();
          expect(getCheckboxByVPNGatewayName('vpn-gw-newark')).toBeChecked();
        });
      });
    });

    describe('given pagination', () => {
      const manyVPNGateways = Array.from({ length: 30 }, (_, idx) =>
        vpnGatewayFactory.build({
          id: idx + 1,
          label: `vpn-gw-${String(idx + 1).padStart(2, '0')}`,
          region: 'us-chicago',
          logs: {
            audit_enabled: false,
            bgp_enabled: true,
            ipsec_enabled: true,
          },
        })
      );

      it('should paginate VPN gateways', async () => {
        await renderComponent({ type, vpnGateways: manyVPNGateways });

        expect(getColumnValuesFromTable()).toHaveLength(25);
        expect(getColumnValuesFromTable()[0]).toEqual('vpn-gw-01');

        await userEvent.click(
          screen.getByRole('button', { name: 'Go to page 2' })
        );

        expect(getColumnValuesFromTable()).toEqual([
          'vpn-gw-26',
          'vpn-gw-27',
          'vpn-gw-28',
          'vpn-gw-29',
          'vpn-gw-30',
        ]);
      });

      it('should show results when filtering on a page that no longer exists', async () => {
        await renderComponent({ type, vpnGateways: manyVPNGateways });

        await userEvent.click(
          screen.getByRole('button', { name: 'Go to page 2' })
        );

        const input = screen.getByPlaceholderText('Search for a vpn gateway');
        await userEvent.click(input);
        await userEvent.type(input, 'vpn-gw-0');

        await waitFor(() =>
          expect(getColumnValuesFromTable()).toEqual([
            'vpn-gw-01',
            'vpn-gw-02',
            'vpn-gw-03',
            'vpn-gw-04',
            'vpn-gw-05',
            'vpn-gw-06',
            'vpn-gw-07',
            'vpn-gw-08',
            'vpn-gw-09',
          ])
        );
      });
    });

    describe('given logging status toggle', () => {
      describe('when "vpnGatewayLoggingSwitchEnabled" flag is disabled', () => {
        it('should render logging status as text without toggles', async () => {
          await renderComponent({ type, vpnGateways });

          expect(screen.queryAllByRole('switch')).toHaveLength(0);
          expect(getColumnValuesFromTable(3)).toEqual([
            'Enabled',
            'Disabled',
            'Enabled',
            'Enabled',
          ]);
        });
      });

      describe('when "vpnGatewayLoggingSwitchEnabled" flag is enabled', () => {
        it(`should render toggles reflecting "${logsKey}" value`, async () => {
          await renderComponent({
            isLoggingSwitchEnabled: true,
            type,
            vpnGateways,
          });

          expect(screen.getAllByRole('switch')).toHaveLength(4);
          expect(
            getLoggingToggleByVPNGatewayName('vpn-gw-atlanta')
          ).not.toBeChecked();
          expect(
            getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
          ).toBeChecked();
        });

        it(`should enable logging immediately and only update "${logsKey}"`, async () => {
          const updateVPNGatewaySpy = mockUpdateVPNGateway();
          await renderComponent({
            isLoggingSwitchEnabled: true,
            type,
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-atlanta')
          );

          await waitFor(() => {
            expect(updateVPNGatewaySpy).toHaveBeenCalledTimes(1);
          });
          expect(updateVPNGatewaySpy).toHaveBeenCalledWith(1, {
            logs: {
              audit_enabled: false,
              [otherLogsKey]: false,
              [logsKey]: true,
            },
          });
          expect(
            screen.queryByRole('button', { name: 'Disable anyway' })
          ).not.toBeInTheDocument();
          expect(
            await screen.findByText(
              'VPN Gateway logging status updated successfully.'
            )
          ).toBeVisible();
        });

        it('should disable logging immediately when VPN gateway is not used by any stream', async () => {
          const updateVPNGatewaySpy = mockUpdateVPNGateway();
          await renderComponent({
            isLoggingSwitchEnabled: true,
            type,
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
          );

          await waitFor(() => {
            expect(updateVPNGatewaySpy).toHaveBeenCalledTimes(1);
          });
          expect(updateVPNGatewaySpy).toHaveBeenCalledWith(2, {
            logs: {
              audit_enabled: false,
              [otherLogsKey]: true,
              [logsKey]: false,
            },
          });
          expect(
            screen.queryByRole('button', { name: 'Disable anyway' })
          ).not.toBeInTheDocument();
        });

        it.each([
          [streamStatus.Active, type],
          [streamStatus.Inactive, type],
          [streamStatus.Provisioning, type],
          [streamStatus.Active, otherType],
          [streamStatus.Inactive, otherType],
          [streamStatus.Provisioning, otherType],
        ])(
          'should ask for confirmation before disabling logging on VPN gateway used by %s %s stream',
          async (status, usingStreamType) => {
            const updateVPNGatewaySpy = mockUpdateVPNGateway();
            const streamUsingVPNGateway = streamFactory.build({
              details: { vpn_gateway_ids: [2] },
              label: 'stream-using-chicago',
              status,
              type: usingStreamType,
            });

            await renderComponent({
              isLoggingSwitchEnabled: true,
              streams: [streamUsingVPNGateway],
              type,
              vpnGateways,
            });

            await userEvent.click(
              getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
            );

            const dialog = await screen.findByTestId('drawer');
            expect(
              within(dialog).getByText('Disable logging for VPN Gateway?')
            ).toBeVisible();
            expect(within(dialog).getByText('vpn-gw-chicago')).toBeVisible();
            expect(
              within(dialog).getByText('stream-using-chicago')
            ).toBeVisible();
            expect(updateVPNGatewaySpy).not.toHaveBeenCalled();

            await userEvent.click(
              within(dialog).getByRole('button', { name: 'Disable anyway' })
            );

            await waitFor(() => {
              expect(updateVPNGatewaySpy).toHaveBeenCalledTimes(1);
            });
            expect(updateVPNGatewaySpy).toHaveBeenCalledWith(
              2,
              expect.objectContaining({
                logs: expect.objectContaining({ [logsKey]: false }),
              })
            );
          }
        );

        it('should not disable logging when confirmation dialog is cancelled', async () => {
          const updateVPNGatewaySpy = mockUpdateVPNGateway();
          const streamUsingVPNGateway = streamFactory.build({
            details: { vpn_gateway_ids: [2] },
            status: streamStatus.Active,
            type,
          });

          await renderComponent({
            isLoggingSwitchEnabled: true,
            streams: [streamUsingVPNGateway],
            type,
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
          );
          const dialog = await screen.findByTestId('drawer');
          await userEvent.click(
            within(dialog).getByRole('button', { name: 'Cancel' })
          );

          await waitFor(() => {
            expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
          });
          expect(updateVPNGatewaySpy).not.toHaveBeenCalled();
        });

        it('should disable logging immediately when VPN gateway is only used by failed streams', async () => {
          const updateVPNGatewaySpy = mockUpdateVPNGateway();
          const failedStreamsUsingVPNGateway = [type, otherType].map(
            (failedStreamType) =>
              streamFactory.build({
                details: { vpn_gateway_ids: [2] },
                status: streamStatus.Failed,
                type: failedStreamType,
              })
          );

          await renderComponent({
            isLoggingSwitchEnabled: true,
            streams: failedStreamsUsingVPNGateway,
            type,
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
          );

          await waitFor(() => {
            expect(updateVPNGatewaySpy).toHaveBeenCalledTimes(1);
          });
          expect(
            screen.queryByRole('button', { name: 'Disable anyway' })
          ).not.toBeInTheDocument();
        });

        it('should disable logging immediately when VPN gateway is only used by currently edited stream', async () => {
          const updateVPNGatewaySpy = mockUpdateVPNGateway();
          const editedStream = streamFactory.build({
            details: { vpn_gateway_ids: [2] },
            id: 999,
            status: streamStatus.Active,
            type,
          });

          await renderComponent({
            isLoggingSwitchEnabled: true,
            mode: 'edit',
            streamId: editedStream.id,
            streams: [editedStream],
            type,
            vpnGatewayIds: [2],
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-chicago')
          );

          await waitFor(() => {
            expect(updateVPNGatewaySpy).toHaveBeenCalledTimes(1);
          });
          expect(
            screen.queryByRole('button', { name: 'Disable anyway' })
          ).not.toBeInTheDocument();
        });

        it('should show error message when updating logging status fails', async () => {
          server.use(
            http.put(vpnGatewayUrl, () => {
              return HttpResponse.json(
                { errors: [{ reason: 'Unable to update VPN gateway.' }] },
                { status: 400 }
              );
            })
          );

          await renderComponent({
            isLoggingSwitchEnabled: true,
            type,
            vpnGateways,
          });

          await userEvent.click(
            getLoggingToggleByVPNGatewayName('vpn-gw-atlanta')
          );

          expect(
            await screen.findByText('Unable to update VPN gateway.')
          ).toBeVisible();
        });
      });
    });
  }
);
